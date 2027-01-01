-- Pickup groups: members pay the host in person. No transfer to the platform, no slip, no commission:
-- agree to the meeting, get the item, tap "received". When everyone has, the host can close the group.
-- Slips already sent for a pickup group keep working as before, so no transferred money is lost.

-- Got the item at the pickup without paying through the platform. Someone who agreed to meet and said
-- nothing for 7 days after it counts too, like the automatic receipt for shipped items.
create or replace function private.picked_up(p_group uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_meetups t join public.groups g on g.id = t.group_id
    where t.group_id = p_group
      and not exists (select 1 from public.group_payment_reports r
        where r.group_id = p_group and r.user_id = p_user
          and (r.status = 'verified' or (r.status = 'reported' and r.revision = g.revision)))
      and (exists (select 1 from public.group_receipts c where c.group_id = p_group and c.user_id = p_user)
        or (t.meet_at <= now() - interval '7 days' and exists (select 1 from public.group_meetup_members a
          where a.group_id = p_group and a.user_id = p_user and a.state in ('agreed', 'seen'))))
  );
$$;
revoke all on function private.picked_up(uuid, uuid) from public, anon, authenticated;

create or replace function public.confirm_group_receipt(p_group uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups%rowtype;
  v_who text;
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if not exists (
    select 1 from public.group_payment_reports r
    join public.groups g on g.id = r.group_id
    where r.group_id = p_group and r.user_id = v_user and r.status = 'verified' and g.owner_id <> v_user
  ) then
    -- Pickup: the member pays the host in person, so there is no slip to wait for.
    select * into v_group from public.groups where id = p_group for update;
    if not found or v_group.owner_id = v_user or v_group.status = 'cancelled' or v_group.closed_at is not null
      or not exists (select 1 from public.group_meetups where group_id = p_group)
      or not exists (select 1 from public.group_members where group_id = p_group and user_id = v_user)
      or not exists (select 1 from public.group_meetup_members
        where group_id = p_group and user_id = v_user and state in ('agreed', 'seen'))
      or exists (select 1 from public.group_payment_reports
        where group_id = p_group and user_id = v_user and revision = v_group.revision and status = 'reported') then
      raise exception 'payment_not_verified' using errcode = '23514';
    end if;
    insert into public.group_receipts (group_id, user_id) values (p_group, v_user)
    on conflict (group_id, user_id) do nothing;
    if found then
      select display_name into v_who from public.profiles where id = v_user;
      perform private.queue_push(array[v_group.owner_id], coalesce(v_group.name, 'กลุ่มของคุณ'),
        coalesce(v_who, 'สมาชิก') || ' ได้ของแล้ว', '/groups/' || p_group, 'meet:' || p_group || ':' || v_user);
    end if;
    return jsonb_build_object('groupId', p_group, 'received', true);
  end if;
  insert into public.group_receipts (group_id, user_id) values (p_group, v_user)
  on conflict (group_id, user_id) do nothing;
  update public.group_disputes set status = 'released', resolved_at = now(), resolved_by = v_user,
    resolution_note = 'ผู้ซื้อยืนยันรับของเอง'
  where group_id = p_group and cycle_number is null and user_id = v_user and status = 'open';
  return jsonb_build_object('groupId', p_group, 'received', true);
end;
$$;

create or replace function private.group_finished(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.groups g
    cross join lateral private.group_payout_summary(g.id) s
    where g.id = p_group
      and s.held_satang = 0
      and (s.payments > 0 or exists (select 1 from public.group_members x
        where x.group_id = g.id and x.user_id <> g.owner_id and private.picked_up(g.id, x.user_id)))
      and not exists (select 1 from public.group_disputes d where d.group_id = g.id and d.status = 'open')
      and (
        (g.billing_mode = 'one_time' and not exists (
          select 1 from public.group_members m
          where m.group_id = g.id and m.user_id <> g.owner_id
            and not exists (select 1 from public.group_payment_reports r
              where r.group_id = g.id and r.user_id = m.user_id and r.status = 'verified')
            and not private.member_refunded(g.id, null, m.user_id)
            and not private.picked_up(g.id, m.user_id)
            and (
              not exists (select 1 from public.group_meetup_members a
                where a.group_id = g.id and a.user_id = m.user_id and a.state = 'declined')
              or exists (select 1 from public.group_payment_reports r
                where r.group_id = g.id and r.user_id = m.user_id and r.status = 'reported')
            )
        ))
        or (g.last_cycle_number is not null and exists (
          select 1 from public.group_cycles c
          where c.group_id = g.id and c.cycle_number = g.last_cycle_number and c.ends_at <= now()))
      )
  );
$$;

-- Once somebody has the item, the meeting can no longer be changed and their answer is final.
create or replace function public.set_group_meetup(p_group uuid, p_place text, p_at timestamptz, p_spot text default '',
  p_lat double precision default null, p_lng double precision default null)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups%rowtype;
  v_place text := btrim(coalesce(p_place, ''));
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select * into v_group from public.groups where id = p_group for update;
  if not found or v_group.owner_id <> v_user then raise exception 'owner_only' using errcode = '42501'; end if;
  if v_group.status = 'cancelled' or v_group.closed_at is not null or v_group.billing_mode = 'monthly'
    or v_group.details->>'deliveryMethod' is distinct from 'pickup' then
    raise exception 'group_unavailable' using errcode = '23514';
  end if;
  if (select count(*) from public.group_members where group_id = p_group) < v_group.capacity then
    raise exception 'group_not_full' using errcode = '23514';
  end if;
  if v_place = '' or p_at is null or p_at < now() - interval '10 minutes' then
    raise exception 'invalid_meetup' using errcode = '22023';
  end if;
  if exists (select 1 from public.group_meetup_members where group_id = p_group and state = 'seen')
    or exists (select 1 from public.group_receipts c join public.group_members m using (group_id, user_id) where c.group_id = p_group)
    or exists (select 1 from public.group_shipments where group_id = p_group) then
    raise exception 'meetup_started' using errcode = '23514';
  end if;
  insert into public.group_meetups (group_id, place, spot, lat, lng, meet_at)
  values (p_group, left(v_place, 180), left(btrim(coalesce(p_spot, '')), 120), p_lat, p_lng, p_at)
  on conflict (group_id) do update set place = excluded.place, spot = excluded.spot, lat = excluded.lat,
    lng = excluded.lng, meet_at = excluded.meet_at, updated_at = now();
  -- A new place or time has to be agreed again.
  delete from public.group_meetup_members where group_id = p_group;
  perform private.queue_push(private.group_member_ids(p_group, v_user), coalesce(v_group.name, 'กลุ่มของคุณ'),
    'หัวกลุ่มนัดรับของแล้ว กดดูสถานที่และเวลา', '/groups/' || p_group, 'meet:' || p_group);
end;
$$;

create or replace function public.answer_group_meetup(p_group uuid, p_state text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups%rowtype;
  v_now text;
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select * into v_group from public.groups where id = p_group for update;
  if not found or v_group.owner_id = v_user
    or not exists (select 1 from public.group_members where group_id = p_group and user_id = v_user) then
    raise exception 'not_group_member' using errcode = '42501';
  end if;
  if v_group.status = 'cancelled' or v_group.closed_at is not null
    or not exists (select 1 from public.group_meetups where group_id = p_group) then
    raise exception 'group_unavailable' using errcode = '23514';
  end if;
  if exists (select 1 from public.group_payment_reports where group_id = p_group and user_id = v_user
    and revision = v_group.revision and status in ('reported', 'verified')) then
    raise exception 'already_paid' using errcode = '23514';
  end if;
  if exists (select 1 from public.group_receipts where group_id = p_group and user_id = v_user) then
    raise exception 'already_received' using errcode = '23514';
  end if;
  select state into v_now from public.group_meetup_members where group_id = p_group and user_id = v_user;
  if not coalesce(case p_state
    when 'agreed' then true
    when 'seen' then v_now = 'agreed'
    when 'declined' then v_now in ('agreed', 'seen') end, false) then
    raise exception 'meetup_step' using errcode = '23514';
  end if;
  insert into public.group_meetup_members (group_id, user_id, state) values (p_group, v_user, p_state)
  on conflict (group_id, user_id) do update set state = excluded.state, updated_at = now();
  if (p_state = 'agreed' and v_now is null) or p_state = 'declined' then
    perform private.queue_push(array[v_group.owner_id], coalesce(v_group.name, 'กลุ่มของคุณ'),
      case p_state when 'agreed' then 'สมาชิกตกลงนัดรับแล้ว' else 'สมาชิกไม่รับของ และไม่ได้จ่าย' end,
      '/groups/' || p_group, 'meet:' || p_group || ':' || v_user);
  end if;
end;
$$;
