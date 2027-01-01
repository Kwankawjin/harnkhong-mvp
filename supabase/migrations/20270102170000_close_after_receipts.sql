-- The owner can close a group as soon as every buyer has the item, without waiting for the payout.
-- Closing never touches payments: private.group_payout_summary and admin_payouts() ignore closed_at,
-- so the admin still sees and pays what the owner is owed after the group is closed.
-- Still required: nothing held, no open problem report, and (monthly) the chosen last cycle ended.
-- New for one-time groups: every buyer must have paid, unless they were refunded or turned the item
-- down at the pickup.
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
      and s.payments > 0 and s.held_satang = 0
      and not exists (select 1 from public.group_disputes d where d.group_id = g.id and d.status = 'open')
      and (
        (g.billing_mode = 'one_time' and not exists (
          select 1 from public.group_members m
          where m.group_id = g.id and m.user_id <> g.owner_id
            and not exists (select 1 from public.group_payment_reports r
              where r.group_id = g.id and r.user_id = m.user_id and r.status = 'verified')
            and not private.member_refunded(g.id, null, m.user_id)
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
revoke all on function private.group_finished(uuid) from public;
