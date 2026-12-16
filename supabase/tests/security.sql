-- Security hardening (20261216140000): chat names come from the profile, push devices
-- cannot be taken over with only an endpoint, and only real push services are accepted.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'sec-owner@example.com'),
  ('00000000-0000-4000-8000-0000000000a2', 'sec-member@example.com');
insert into public.profiles (id, display_name) values
  ('00000000-0000-4000-8000-0000000000a1', 'Owner A'),
  ('00000000-0000-4000-8000-0000000000a2', 'Member B')
on conflict (id) do update set display_name = excluded.display_name;

-- ---------------------------------------------------------------- push devices
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);

do $$
begin
  perform public.save_push_subscription('https://evil.example.com/x', repeat('k', 40), repeat('a', 16));
  raise exception 'FAIL: arbitrary push endpoint was accepted';
exception when sqlstate '22023' then null;
end $$;

select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/victim', repeat('k', 40), repeat('a', 16));

-- Member B knows the endpoint but not the browser keys: must not take it over.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a2', true);
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/victim', repeat('x', 40), repeat('y', 16));

reset role;
do $$
begin
  if (select user_id from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/victim')
     <> '00000000-0000-4000-8000-0000000000a1' then
    raise exception 'FAIL: push device was taken over with only its endpoint';
  end if;
end $$;

-- Same browser (same keys) signing in as B moves the device, as before.
set local role authenticated;
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/victim', repeat('k', 40), repeat('a', 16));
reset role;
do $$
begin
  if (select user_id from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/victim')
     <> '00000000-0000-4000-8000-0000000000a2' then
    raise exception 'FAIL: same browser could not switch account';
  end if;
end $$;

-- ---------------------------------------------------------------- chat sender name
insert into public.groups (id, listing_id, owner_id, request_id, name, visibility, capacity, product_satang, delivery_per_member_satang)
values ('00000000-0000-4000-8000-0000000000b1'::uuid, 'p1', '00000000-0000-4000-8000-0000000000a1', gen_random_uuid(), 'Sec group', 'public', 3, 100, 0);
insert into public.group_members (group_id, user_id, display_name)
values ('00000000-0000-4000-8000-0000000000b1'::uuid, '00000000-0000-4000-8000-0000000000a2', 'Member B')
on conflict do nothing;

-- Member B tries to post as the admin; the stored name must be B's profile name.
set local role authenticated;
insert into public.group_messages (group_id, sender_id, sender_name, body)
values ('00000000-0000-4000-8000-0000000000b1'::uuid, '00000000-0000-4000-8000-0000000000a2', 'แอดมินหารของ', 'โอนเงินมาที่บัญชีนี้');
reset role;
do $$
begin
  if (select sender_name from public.group_messages
      where group_id = '00000000-0000-4000-8000-0000000000b1'::uuid) <> 'Member B' then
    raise exception 'FAIL: chat sender_name was spoofed';
  end if;
end $$;

rollback;
