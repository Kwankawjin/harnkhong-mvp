-- Monthly groups: once the running round is the last one, the owner can remove everyone right away and
-- then close the group without waiting for the month to end. Money stays safe: a member whose slip is
-- being checked, or who paid and has not received yet, still cannot be removed.

-- The running round is the one the owner chose as the last.
create or replace function private.in_last_round(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group and g.billing_mode = 'monthly' and g.last_cycle_number is not null
      and g.last_cycle_number <= (select max(c.cycle_number) from public.group_cycles c where c.group_id = g.id)
  );
$$;
-- Last round, only the owner is left, and no slip is waiting for a check.
create or replace function private.emptied_in_last_round(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.in_last_round(p_group)
    and not exists (select 1 from public.group_members m join public.groups g on g.id = m.group_id
      where m.group_id = p_group and m.user_id <> g.owner_id)
    and not exists (select 1 from public.group_cycle_members m join public.group_cycles c on c.id = m.cycle_id
      where c.group_id = p_group and m.payment_status = 'reported');
$$;
revoke all on function private.in_last_round(uuid) from public, anon, authenticated;
revoke all on function private.emptied_in_last_round(uuid) from public, anon, authenticated;

-- Remove a member: the last round allows people who paid and received.
create or replace function private.remove_group_member(p_group uuid, p_member uuid, p_request uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups%rowtype;
  v_last_round boolean;
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select * into v_group from public.groups where id = p_group for update;
  if not found or v_group.status = 'cancelled' then raise exception 'group_unavailable' using errcode = 'P0002'; end if;
  if v_group.owner_id <> v_user then raise exception 'owner_only' using errcode = '42501'; end if;
  if v_group.closed_at is not null then raise exception 'group_closed' using errcode = '23514'; end if;
  if p_member = v_user then raise exception 'owner_must_transfer' using errcode = '23514'; end if;
  -- In the last round the owner may empty the group: a member who paid can go once they have the item.
  v_last_round := private.in_last_round(p_group);
  if v_last_round and exists (
    select 1 from public.group_cycle_members m join public.group_cycles c on c.id = m.cycle_id
    where c.group_id = p_group and m.user_id = p_member and m.payment_status = 'reported' and c.status <> 'closed'
  ) then
    raise exception 'member_slip_pending' using errcode = '23514';
  end if;
  if v_last_round and exists (
    select 1 from public.group_cycle_members m join public.group_cycles c on c.id = m.cycle_id
    where c.group_id = p_group and m.user_id = p_member and m.payment_status = 'verified' and c.status <> 'closed'
      and not private.member_refunded(p_group, c.cycle_number, p_member)
      and not private.member_received(p_group, c.cycle_number, p_member)
  ) then
    raise exception 'member_not_received' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.group_payment_reports r
    where r.group_id = p_group and r.user_id = p_member and r.status in ('reported', 'verified')
      and not private.member_refunded(p_group, null, p_member)
  ) or (not v_last_round and exists (
    select 1 from public.group_cycle_members m join public.group_cycles c on c.id = m.cycle_id
    where c.group_id = p_group and m.user_id = p_member and m.payment_status in ('reported', 'verified')
      and c.status <> 'closed' and not private.member_refunded(p_group, c.cycle_number, p_member)
  )) then
    raise exception 'member_has_paid' using errcode = '23514';
  end if;
  delete from public.group_members where group_id = p_group and user_id = p_member;
  if not found then raise exception 'not_group_member' using errcode = '42501'; end if;
  update public.groups set revision = revision + 1, status = 'awaiting_approval', updated_at = now()
  where id = p_group returning * into v_group;
  delete from public.group_approvals where group_id = p_group;
  perform private.refresh_group_totals(p_group);
  perform private.record_group_event(p_group, v_group.revision, 'member_left', v_user, p_request,
    jsonb_build_object('removed_user_id', p_member));
  return p_group;
end;
$$;

-- Payout: see the note on people who left without paying.
create or replace function private.group_payout_summary(p_group uuid)
returns table (
  gross_satang bigint, commission_satang bigint, net_satang bigint,
  held_satang bigint, releasable_satang bigint,
  paid_out_satang bigint, owed_satang bigint, payments integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with g as (
    select id, owner_id, last_cycle_number from public.groups where id = p_group and pricing_mode = 'seat_v3'
  ),
  one_time as (
    select r.user_id, r.amount_satang as amount, r.verified_at,
           (not exists (select 1 from public.group_disputes d where d.group_id = g.id and d.cycle_number is null and d.status = 'open')
            and (exists (select 1 from public.group_payout_releases x where x.group_id = g.id and x.cycle_number is null)
              or not exists (
                select 1 from public.group_payment_reports r2
                where r2.group_id = g.id and r2.status = 'verified' and r2.user_id <> g.owner_id
                  and not private.member_received(g.id, null, r2.user_id)
                  and not private.member_refunded(g.id, null, r2.user_id)
              ))) as released
    from public.group_payment_reports r join g on g.id = r.group_id
    where r.status = 'verified' and r.user_id <> g.owner_id
      and not private.member_refunded(g.id, null, r.user_id)
  ),
  monthly as (
    select m.user_id, m.amount_satang as amount, m.verified_at,
           (not exists (select 1 from public.group_disputes d where d.group_id = g.id and d.cycle_number = c.cycle_number and d.status = 'open')
            and (exists (select 1 from public.group_payout_releases x where x.group_id = g.id and x.cycle_number = c.cycle_number)
              or not exists (
                select 1 from public.group_cycle_members m2
                where m2.cycle_id = c.id and m2.user_id <> g.owner_id
                  and not private.member_refunded(g.id, c.cycle_number, m2.user_id)
                  -- The group is ending: someone who left without paying no longer holds up the others' money.
                  and not (g.last_cycle_number is not null and coalesce(m2.payment_status, 'rejected') = 'rejected'
                    and not exists (select 1 from public.group_members gm where gm.group_id = g.id and gm.user_id = m2.user_id))
                  and (m2.payment_status is distinct from 'verified' or not private.member_received(g.id, c.cycle_number, m2.user_id))
              ))) as released
    from public.group_cycle_members m
    join public.group_cycles c on c.id = m.cycle_id
    join g on g.id = c.group_id
    where m.payment_status = 'verified' and m.user_id <> g.owner_id
      and not private.member_refunded(g.id, c.cycle_number, m.user_id)
  ),
  received as (
    select p.amount, p.released,
           case when private.commission_waived(g.owner_id, p.verified_at) then 0
                else private.platform_commission(p.amount) end as commission
    from (select * from one_time union all select * from monthly) p cross join g
  ),
  totals as (
    select coalesce(sum(amount), 0)::bigint as gross,
           coalesce(sum(commission), 0)::bigint as commission,
           coalesce(sum(amount - commission) filter (where not released), 0)::bigint as held,
           coalesce(sum(amount - commission) filter (where released), 0)::bigint as releasable,
           count(*)::integer as payments
    from received
  ),
  paid as (
    select coalesce(sum(p.net_satang), 0)::bigint as paid_out from public.group_payouts p where p.group_id = p_group
  )
  select t.gross, t.commission, t.gross - t.commission, t.held, t.releasable, p.paid_out,
         greatest(t.releasable - p.paid_out, 0), t.payments
  from totals t cross join paid p;
$$;

-- Finished: also when the owner has emptied the group in its last round.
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
      and (s.payments > 0 or private.emptied_in_last_round(g.id) or exists (select 1 from public.group_members x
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
        or private.emptied_in_last_round(g.id)
        or (g.last_cycle_number is not null and exists (
          select 1 from public.group_cycles c
          where c.group_id = g.id and c.cycle_number = g.last_cycle_number and c.ends_at <= now()))
      )
  );
$$;

-- Nobody new joins a closed group or a last round.
create or replace function private.join_group(p_group uuid,p_request uuid,p_token uuid default null)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_group public.groups%rowtype; v_name text;
begin
  if v_user is null then raise exception 'authentication_required' using errcode='42501'; end if;
  if p_request is null then raise exception 'request_id_required' using errcode='22023'; end if;
  select * into v_group from public.groups where id=p_group for update;
  if not found or v_group.status='cancelled' then raise exception 'group_unavailable' using errcode='P0002'; end if;
  if exists(select 1 from public.group_members where group_id=p_group and user_id=v_user) then return p_group; end if;
  if coalesce(v_group.details->>'closesAt','') <> '' and (v_group.details->>'closesAt')::date < current_date then
    raise exception 'group_closed' using errcode='23514';
  end if;
  if v_group.closed_at is not null or private.in_last_round(p_group) then raise exception 'group_closed' using errcode='23514'; end if;
  if v_group.visibility='link' and not exists(select 1 from private.group_invites where group_id=p_group and token=p_token) then raise exception 'invite_invalid' using errcode='42501'; end if;
  if (select count(*) from public.group_members where group_id=p_group)>=v_group.capacity then raise exception 'full_group' using errcode='23514'; end if;
  select display_name into v_name from public.profiles where id=v_user;
  if v_name is null then raise exception 'profile_required' using errcode='23514'; end if;
  insert into public.group_members(group_id,user_id,display_name) values(p_group,v_user,v_name);
  update public.groups set revision=revision+1,status='awaiting_approval',updated_at=now() where id=p_group returning * into v_group;
  delete from public.group_approvals where group_id=p_group;
  perform private.refresh_group_totals(p_group);
  perform private.record_group_event(p_group,v_group.revision,'member_joined',v_user,p_request,'{}'::jsonb);
  return p_group;
end; $$;

-- No payment reminders to people who were removed, or for closed groups.
do $do$
declare
  v_def text := replace(pg_get_functiondef('private.queue_due_payment_pushes()'::regprocedure), E'\r', '');
  v_from text := E'      and c.ends_at > now()\n';
begin
  if position(v_from in v_def) = 0 then raise exception 'queue_due_payment_pushes changed'; end if;
  execute replace(v_def, v_from, v_from || E'      and g.closed_at is null\n      and exists (select 1 from public.group_members still where still.group_id = g.id and still.user_id = m.user_id)\n');
end;
$do$;
