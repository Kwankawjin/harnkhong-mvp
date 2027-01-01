-- Pickup groups: the host sets a place and time, members agree, see the item, then pay and attach the slip.

create table if not exists public.group_meetups (
  group_id uuid primary key references public.groups(id) on delete cascade,
  place text not null check (char_length(place) between 1 and 180),
  spot text not null default '' check (char_length(spot) <= 120),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  meet_at timestamptz not null,
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create table if not exists public.group_meetup_members (
  group_id uuid not null,
  user_id uuid not null,
  state text not null check (state in ('agreed', 'seen', 'declined')),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id),
  foreign key (group_id, user_id) references public.group_members(group_id, user_id) on delete cascade
);
alter table public.group_meetups enable row level security;
alter table public.group_meetup_members enable row level security;
revoke all on public.group_meetups, public.group_meetup_members from anon, authenticated;
grant select on public.group_meetups, public.group_meetup_members to authenticated;
drop policy if exists "Group members read the meetup" on public.group_meetups;
create policy "Group members read the meetup" on public.group_meetups for select to authenticated
using (private.is_group_member(group_id, (select auth.uid())));
drop policy if exists "Host and the member read a meetup answer" on public.group_meetup_members;
create policy "Host and the member read a meetup answer" on public.group_meetup_members for select to authenticated
using (user_id = (select auth.uid())
  or exists (select 1 from public.groups g where g.id = group_meetup_members.group_id and g.owner_id = (select auth.uid())));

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
revoke all on function public.set_group_meetup(uuid, text, timestamptz, text, double precision, double precision) from public, anon;
grant execute on function public.set_group_meetup(uuid, text, timestamptz, text, double precision, double precision) to authenticated;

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
revoke all on function public.answer_group_meetup(uuid, text) from public, anon;
grant execute on function public.answer_group_meetup(uuid, text) to authenticated;

-- Pickup members pay when they see the item, so the "pay within 3 days" reminder is not for them
-- (a rejected slip still is). Patches the live function in place; fails loudly if it changed.
do $do$
declare
  v_def text := replace(pg_get_functiondef('private.queue_due_payment_pushes()'::regprocedure), E'\r', '');
  v_from text := 'and (pr.status is null or pr.status = ''rejected'')';
  v_to text := 'and (pr.status = ''rejected'' or (pr.status is null and g.details->>''deliveryMethod'' is distinct from ''pickup''))';
begin
  if position(v_to in v_def) > 0 then return; end if;
  if position(v_from in v_def) = 0 then raise exception 'queue_due_payment_pushes changed'; end if;
  execute replace(v_def, v_from, v_to);
end $do$;
