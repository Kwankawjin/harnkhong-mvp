-- 1. Nobody has to press "confirm the total" any more.
-- 2. Owners see whose slip passed, so their page can move to the shipping step.
-- 3. Owners attach a parcel photo and tracking number for each member.

-- A full one-time group is confirmed for its current revision when the transaction ends.
-- Deferred, because joining/editing first raises the revision and then clears the approvals.
create or replace function private.auto_confirm_full_group()
returns trigger language plpgsql security definer set search_path to '' as $$
declare
  v_group public.groups%rowtype;
begin
  select * into v_group from public.groups where id = new.id;
  if not found or v_group.status = 'cancelled' or v_group.closed_at is not null
    or coalesce(v_group.billing_mode, 'one_time') = 'monthly'
    or (select count(*) from public.group_members where group_id = v_group.id) <> v_group.capacity then
    return null;
  end if;
  insert into public.group_approvals (group_id, user_id, revision)
  select m.group_id, m.user_id, v_group.revision from public.group_members m where m.group_id = v_group.id
  on conflict (group_id, user_id) do update set revision = excluded.revision, approved_at = now()
    where public.group_approvals.revision <> excluded.revision;
  update public.groups
  set admin_approved_revision = v_group.revision, admin_approved_at = now(), admin_approved_by = null, status = 'ready'
  where id = v_group.id and (admin_approved_revision is distinct from v_group.revision or status <> 'ready');
  return null;
end;
$$;
revoke all on function private.auto_confirm_full_group() from public, anon, authenticated;
drop trigger if exists groups_auto_confirm_full on public.groups;
create constraint trigger groups_auto_confirm_full
  after update of revision on public.groups
  deferrable initially deferred
  for each row execute function private.auto_confirm_full_group();

-- Monthly: the owner never transfers, so their own row is confirmed as the round opens.
create or replace function private.open_group_cycle(p_group uuid, p_number integer)
returns uuid language plpgsql security definer set search_path to '' as $$
declare
  v_group public.groups%rowtype;
  v_cycle uuid;
  v_total bigint;
begin
  select * into v_group from public.groups where id = p_group;
  v_total := v_group.product_satang + v_group.delivery_per_member_satang * v_group.capacity;
  insert into public.group_cycles (group_id, cycle_number, starts_at, ends_at, capacity,
    product_satang, delivery_per_member_satang, service_satang, total_satang)
  values (p_group, p_number, private.add_month(v_group.cycle_anchor, p_number - 1),
    private.add_month(v_group.cycle_anchor, p_number), v_group.capacity,
    v_group.product_satang, v_group.delivery_per_member_satang, 0, v_total)
  returning id into v_cycle;
  insert into public.group_cycle_members (cycle_id, user_id, seat_index, amount_satang, confirmed_at)
  select v_cycle, s.user_id, s.seat_index, s.amount_satang,
    case when s.user_id = v_group.owner_id then now() end
  from private.seat_amounts(v_group.owner_id, v_group.capacity, v_group.product_satang,
    v_group.delivery_per_member_satang, private.group_seat_members(p_group)) s;
  return v_cycle;
end;
$$;

-- Slip results (status only, never the slip) for one-time groups I own.
create or replace function public.my_group_slips()
returns table (group_id uuid, user_id uuid, status text)
language sql stable security definer set search_path to '' as $$
  select r.group_id, r.user_id, r.status::text
  from public.group_payment_reports r
  join public.groups g on g.id = r.group_id and g.revision = r.revision
  where g.owner_id = auth.uid() and r.user_id <> g.owner_id
$$;
revoke all on function public.my_group_slips() from public, anon;
grant execute on function public.my_group_slips() to authenticated;

create table if not exists public.group_parcels (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  cycle_number integer,
  user_id uuid not null references auth.users(id) on delete cascade,
  carrier text not null check (char_length(carrier) between 1 and 40),
  tracking text not null check (tracking ~ '^[A-Z0-9-]{6,30}$'),
  photo_path text not null,
  sent_at timestamptz not null default now()
);
create unique index if not exists group_parcels_one_time_idx on public.group_parcels (group_id, user_id) where cycle_number is null;
create unique index if not exists group_parcels_cycle_idx on public.group_parcels (group_id, cycle_number, user_id) where cycle_number is not null;
create index if not exists group_parcels_user_idx on public.group_parcels (user_id);
alter table public.group_parcels enable row level security;
revoke all on public.group_parcels from anon, authenticated;
grant select on public.group_parcels to authenticated;
drop policy if exists "Host, receiver and admin read a parcel" on public.group_parcels;
create policy "Host, receiver and admin read a parcel" on public.group_parcels for select to authenticated
using (
  user_id = (select auth.uid()) or private.is_admin()
  or exists (select 1 from public.groups g where g.id = group_parcels.group_id and g.owner_id = (select auth.uid()))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('parcel-photos', 'parcel-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "Hosts upload parcel photos" on storage.objects;
create policy "Hosts upload parcel photos" on storage.objects for insert to authenticated
with check (
  bucket_id = 'parcel-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.groups g
    where g.id::text = (storage.foldername(objects.name))[2] and g.owner_id = (select auth.uid()))
);
drop policy if exists "Host, receiver and admin see parcel photos" on storage.objects;
create policy "Host, receiver and admin see parcel photos" on storage.objects for select to authenticated
using (bucket_id = 'parcel-photos' and exists (select 1 from public.group_parcels p where p.photo_path = objects.name));

-- One parcel per member whose slip passed. The last one marks the whole group/round as shipped.
create or replace function public.send_group_parcel(p_group uuid, p_cycle_number integer, p_member uuid,
  p_carrier text, p_tracking text, p_photo_path text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups%rowtype;
  v_tracking text := upper(regexp_replace(coalesce(p_tracking, ''), '\s', '', 'g'));
  v_left integer;
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select * into v_group from public.groups where id = p_group for update;
  if not found or v_group.owner_id <> v_user then raise exception 'owner_only' using errcode = '42501'; end if;
  if v_group.status = 'cancelled' or v_group.closed_at is not null then raise exception 'group_unavailable' using errcode = '23514'; end if;
  if p_member = v_user then raise exception 'invalid_parcel_member' using errcode = '23514'; end if;
  if v_tracking !~ '^[A-Z0-9-]{6,30}$' then raise exception 'invalid_tracking' using errcode = '23514'; end if;
  if coalesce(p_photo_path, '') not like v_user::text || '/' || p_group::text || '/%'
    or not exists (select 1 from storage.objects o where o.bucket_id = 'parcel-photos' and o.name = p_photo_path) then
    raise exception 'parcel_photo_missing' using errcode = '23514';
  end if;
  if p_cycle_number is null then
    if not exists (select 1 from public.group_payment_reports r
      where r.group_id = p_group and r.user_id = p_member and r.revision = v_group.revision and r.status = 'verified') then
      raise exception 'nothing_paid_yet' using errcode = '23514';
    end if;
  elsif not exists (select 1 from public.group_cycles c join public.group_cycle_members m on m.cycle_id = c.id
    where c.group_id = p_group and c.cycle_number = p_cycle_number and m.user_id = p_member and m.payment_status = 'verified') then
    raise exception 'nothing_paid_yet' using errcode = '23514';
  end if;
  insert into public.group_parcels (group_id, cycle_number, user_id, carrier, tracking, photo_path)
  values (p_group, p_cycle_number, p_member, btrim(p_carrier), v_tracking, p_photo_path);
  if p_cycle_number is null then
    select count(*) into v_left from public.group_members m
    where m.group_id = p_group and m.user_id <> v_user and not exists (select 1 from public.group_parcels p
      where p.group_id = p_group and p.cycle_number is null and p.user_id = m.user_id);
  else
    select count(*) into v_left from public.group_cycles c join public.group_cycle_members m on m.cycle_id = c.id
    where c.group_id = p_group and c.cycle_number = p_cycle_number and m.user_id <> v_user
      and not exists (select 1 from public.group_parcels p
        where p.group_id = p_group and p.cycle_number = p_cycle_number and p.user_id = m.user_id);
  end if;
  if v_left = 0 then perform public.mark_group_shipped(p_group, p_cycle_number, null); end if;
  perform private.queue_push(array[p_member], coalesce(v_group.name, 'กลุ่มของคุณ'),
    'หัวกลุ่มส่งของให้คุณแล้ว ดูเลขพัสดุในหน้ากลุ่ม', '/groups/' || p_group, 'parcel:' || p_group);
  return jsonb_build_object('left', v_left);
end;
$$;
revoke all on function public.send_group_parcel(uuid, integer, uuid, text, text, text) from public, anon;
grant execute on function public.send_group_parcel(uuid, integer, uuid, text, text, text) to authenticated;
