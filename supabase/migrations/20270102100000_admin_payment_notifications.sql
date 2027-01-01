-- Slips can now pass without an admin (Edge Function auto-verify-slip), so:
--   * members are told "the slip passed", not "an admin confirmed it"
--   * admins are told about every payment that passed, with how many members have paid
--   * admins are told when a slip needs a person to look at it

create or replace function private.admin_ids()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(id), '{}') from auth.users where raw_app_meta_data ->> 'role' = 'admin'
$$;
revoke all on function private.admin_ids() from public, anon, authenticated;

/** Paid and total payers of a group's current round (p_cycle null = one-time group). The owner never pays. */
create or replace function private.payment_progress(p_group uuid, p_cycle uuid)
returns table (paid integer, total integer)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) filter (where s.payment_status = 'verified')::integer, count(*)::integer
  from public.group_cycle_members s
  join public.groups g on g.id = p_group
  where p_cycle is not null and s.cycle_id = p_cycle and s.user_id <> g.owner_id
  having p_cycle is not null
  union all
  select count(r.id)::integer, count(*)::integer
  from public.group_members m
  join public.groups g on g.id = m.group_id
  left join public.group_payment_reports r
    on r.group_id = g.id and r.user_id = m.user_id and r.revision = g.revision and r.status = 'verified'
  where p_cycle is null and m.group_id = p_group and m.user_id <> g.owner_id
  having p_cycle is null
$$;
revoke all on function private.payment_progress(uuid, uuid) from public, anon, authenticated;

create or replace function private.push_admin_paid(p_group uuid, p_cycle uuid, p_user uuid, p_amount bigint, p_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_who text;
  v_paid integer;
  v_total integer;
begin
  select display_name into v_who from public.profiles where id = p_user;
  select paid, total into v_paid, v_total from private.payment_progress(p_group, p_cycle);
  perform private.queue_push(
    private.admin_ids(),
    case when v_paid >= v_total then 'จ่ายครบทุกคนแล้ว เช็กเงินเข้าได้เลย' else 'มีคนโอนเข้ามาแล้ว' end,
    format('%s โอน ฿%s · %s · จ่ายแล้ว %s/%s คน', coalesce(v_who, 'สมาชิก'),
      to_char(p_amount / 100.0, 'FM999,999,990.00'), coalesce(p_label, 'กลุ่ม'), v_paid, v_total),
    '/admin', 'admin-paid:' || p_group || ':' || p_user
  );
end;
$$;
revoke all on function private.push_admin_paid(uuid, uuid, uuid, bigint, text) from public, anon, authenticated;

create or replace function private.push_on_payment_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if new.status is not distinct from old.status or new.status not in ('verified', 'rejected') then
    return null;
  end if;
  select name into v_name from public.groups where id = new.group_id;
  perform private.queue_push(
    array[new.user_id],
    case new.status when 'verified' then 'สลิปผ่านแล้ว ✅' else 'สลิปไม่ผ่าน กรุณาส่งใหม่' end,
    coalesce(v_name, 'กลุ่มของคุณ'),
    '/groups/' || new.group_id,
    'slip:' || new.group_id
  );
  if new.status = 'verified' then
    perform private.push_admin_paid(new.group_id, null, new.user_id, new.amount_satang, v_name);
  end if;
  return null;
exception when others then
  raise warning 'push_on_payment_report skipped: %', sqlerrm;
  return null;
end;
$$;

create or replace function private.push_on_cycle_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group uuid;
  v_name text;
  v_cycle integer;
begin
  if new.payment_status is not distinct from old.payment_status
     or new.payment_status not in ('verified', 'rejected') then
    return null;
  end if;
  select c.group_id, c.cycle_number, g.name into v_group, v_cycle, v_name
  from public.group_cycles c join public.groups g on g.id = c.group_id
  where c.id = new.cycle_id;
  perform private.queue_push(
    array[new.user_id],
    case new.payment_status when 'verified' then 'สลิปผ่านแล้ว ✅' else 'สลิปไม่ผ่าน กรุณาส่งใหม่' end,
    format('%s · รอบที่ %s', coalesce(v_name, 'กลุ่มของคุณ'), v_cycle),
    '/groups/' || v_group,
    'slip:' || v_group
  );
  if new.payment_status = 'verified' then
    perform private.push_admin_paid(v_group, new.cycle_id, new.user_id, new.amount_satang,
      format('%s รอบที่ %s', coalesce(v_name, 'กลุ่ม'), v_cycle));
  end if;
  return null;
exception when others then
  raise warning 'push_on_cycle_payment skipped: %', sqlerrm;
  return null;
end;
$$;

-- Called by auto-verify-slip when it cannot decide by itself.
create or replace function public.notify_admin_slip_review(p_group uuid, p_user uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_who text;
begin
  select name into v_name from public.groups where id = p_group;
  select display_name into v_who from public.profiles where id = p_user;
  perform private.queue_push(
    private.admin_ids(), 'มีสลิปรอแอดมินตรวจ',
    concat_ws(' · ', coalesce(v_who, 'สมาชิก'), v_name, nullif(btrim(p_reason), '')),
    '/admin', 'admin-review:' || p_group || ':' || p_user
  );
end;
$$;
revoke all on function public.notify_admin_slip_review(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.notify_admin_slip_review(uuid, uuid, text) to service_role;

-- The admin's bell on the website: payments of the last 14 days.
create or replace function public.admin_recent_payments()
returns table (id text, group_name text, cycle integer, payer text, amount_satang bigint, status text, at timestamptz, paid integer, total integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return query
  select x.id, x.name, x.cycle, coalesce(p.display_name, '')::text, x.amount, x.status, x.at, n.paid, n.total
  from (
    select 'one:' || r.id::text as id, g.id as gid, null::uuid as cid, g.name::text as name, null::integer as cycle,
      r.user_id, r.amount_satang::bigint as amount, r.status::text as status, coalesce(r.verified_at, r.reported_at) as at
    from public.group_payment_reports r join public.groups g on g.id = r.group_id
    where r.revision = g.revision and r.user_id <> g.owner_id
    union all
    select 'cyc:' || c.id::text || ':' || s.user_id::text, g.id, c.id, g.name::text, c.cycle_number,
      s.user_id, s.amount_satang::bigint, s.payment_status::text, coalesce(s.verified_at, s.reported_at)
    from public.group_cycle_members s
    join public.group_cycles c on c.id = s.cycle_id
    join public.groups g on g.id = c.group_id
    where s.user_id <> g.owner_id
  ) x
  left join public.profiles p on p.id = x.user_id
  cross join lateral private.payment_progress(x.gid, x.cid) n
  where x.status in ('reported', 'verified') and x.at > now() - interval '14 days'
  order by x.at desc
  limit 50;
end;
$$;
revoke all on function public.admin_recent_payments() from public, anon;
grant execute on function public.admin_recent_payments() to authenticated;

notify pgrst, 'reload schema';
