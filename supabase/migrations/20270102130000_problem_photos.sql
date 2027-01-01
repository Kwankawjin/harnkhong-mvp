-- Members can attach one photo when they report a problem with an order. Only they and admins can open it.
alter table public.group_disputes add column if not exists photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('problem-photos', 'problem-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "Members upload problem photos" on storage.objects;
create policy "Members upload problem photos" on storage.objects for insert to authenticated
with check (
  bucket_id = 'problem-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.group_members m
    where m.group_id::text = (storage.foldername(objects.name))[2] and m.user_id = (select auth.uid()))
);
drop policy if exists "Reporter and admin see problem photos" on storage.objects;
create policy "Reporter and admin see problem photos" on storage.objects for select to authenticated
using (bucket_id = 'problem-photos'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or private.is_admin()));

-- Replaced, not overloaded: calls without a photo keep working through the default.
drop function if exists public.report_group_problem(uuid, integer, text);
create or replace function public.report_group_problem(p_group uuid, p_cycle_number integer, p_reason text, p_photo_path text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_user uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_id uuid;
begin
  if v_user is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if char_length(v_reason) not between 5 and 1000 then raise exception 'problem_reason_required' using errcode = '22023'; end if;
  if p_photo_path is not null and (p_photo_path not like v_user::text || '/' || p_group::text || '/%'
    or not exists (select 1 from storage.objects o where o.bucket_id = 'problem-photos' and o.name = p_photo_path)) then
    raise exception 'problem_photo_missing' using errcode = '23514';
  end if;
  if p_cycle_number is null then
    if not exists (select 1 from public.group_payment_reports r join public.groups g on g.id = r.group_id
                   where r.group_id = p_group and r.user_id = v_user and r.status = 'verified' and g.owner_id <> v_user) then
      raise exception 'payment_not_verified' using errcode = '23514';
    end if;
  elsif not exists (select 1 from public.group_cycle_members m join public.group_cycles c on c.id = m.cycle_id
                    where c.group_id = p_group and c.cycle_number = p_cycle_number
                      and m.user_id = v_user and m.payment_status = 'verified') then
    raise exception 'payment_not_verified' using errcode = '23514';
  end if;
  -- Too late once receipt is confirmed, by the member or automatically.
  if private.member_received(p_group, p_cycle_number, v_user) then
    raise exception 'already_received' using errcode = '23514';
  end if;
  insert into public.group_disputes (group_id, cycle_number, user_id, reason, photo_path)
  values (p_group, p_cycle_number, v_user, v_reason, p_photo_path)
  returning id into v_id;
  return jsonb_build_object('disputeId', v_id, 'status', 'open');
exception when unique_violation then
  raise exception 'problem_already_reported' using errcode = '23505';
end;
$$;
revoke all on function public.report_group_problem(uuid, integer, text, text) from public, anon;
grant execute on function public.report_group_problem(uuid, integer, text, text) to authenticated;

create or replace function public.admin_disputes()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(row_to_json(x) order by (x.status = 'open') desc, x.created_at desc)
    from (
      select d.id, d.group_id, g.name as group_name, d.cycle_number, d.user_id,
             coalesce(pm.display_name, 'สมาชิก') as member_name, coalesce(um.email, '') as member_email,
             g.owner_id, coalesce(po.display_name, 'เจ้าของกลุ่ม') as owner_name,
             d.reason, d.photo_path, d.status, d.created_at, d.resolved_at, d.resolution_note,
             s.shipped_at
      from public.group_disputes d
      join public.groups g on g.id = d.group_id
      left join public.profiles pm on pm.id = d.user_id
      left join auth.users um on um.id = d.user_id
      left join public.profiles po on po.id = g.owner_id
      left join public.group_shipments s on s.group_id = d.group_id and s.cycle_number is not distinct from d.cycle_number
      order by d.created_at desc
      limit 200
    ) x), '[]'::jsonb);
end;
$$;
