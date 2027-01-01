-- Checks for 20261120210000_shipping_auto_receipt_disputes.sql. Run the whole file in one
-- transaction: it creates fake users and a group, prints the results, then rolls everything back.
-- Needs a products row with id 'p1'.
begin;
-- 1. Money held / released at each step
create temp table out(step text, held bigint, releasable bigint, owed bigint) on commit drop;
-- owner o, members a and b, both paid 100.00 (10000 satang), verified
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA group', 'link', 3, 30000, 0, 'seat_v3');
insert into public.group_payment_reports (group_id, user_id, revision, amount_satang, status, verified_at, verified_by)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c'),
       ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c');
insert into out select 'paid, not shipped', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
insert into public.group_shipments (group_id, shipped_at, shipped_by) values ('11111111-0000-0000-0000-000000000001', now() - interval '3 days', '00000000-0000-0000-0000-00000000000c');
insert into out select 'shipped 3 days ago', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
update public.group_shipments set shipped_at = now() - interval '8 days';
insert into out select 'shipped 8 days ago -> auto', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
insert into public.group_disputes (group_id, user_id, reason) values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','ของไม่มาถึง');
insert into out select 'b reported problem', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
update public.group_disputes set status = 'refunded';
insert into out select 'admin refunded b', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
update public.group_disputes set status = 'released';
insert into out select 'admin released b instead', held_satang, releasable_satang, owed_satang from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
select * from out;

rollback;

begin;
-- 2. Who may call which function
create temp table out(step text, held bigint, releasable bigint, owed bigint) on commit drop;
-- owner o, members a and b, both paid 100.00 (10000 satang), verified
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA group', 'link', 3, 30000, 0, 'seat_v3');
insert into public.group_payment_reports (group_id, user_id, revision, amount_satang, status, verified_at, verified_by)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c'),
       ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c');
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
-- member a cannot mark shipped
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.mark_group_shipped('11111111-0000-0000-0000-000000000001'); insert into r values ('a marks shipped','ALLOWED (bad)'); exception when others then insert into r values ('a marks shipped', sqlerrm); end $$;
-- owner marks shipped twice: keeps first time
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into r select 'owner ship #1', (public.mark_group_shipped('11111111-0000-0000-0000-000000000001', null, 'Kerry 123'))->>'shippedAt';
update public.group_shipments set shipped_at = shipped_at - interval '2 days';
insert into r select 'owner ship #2 keeps first', ((public.mark_group_shipped('11111111-0000-0000-0000-000000000001'))->>'shippedAt')::timestamptz < now() - interval '1 day';
-- b reports a problem; twice fails
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into r select 'b reports', (public.report_group_problem('11111111-0000-0000-0000-000000000001', null, 'ของยังไม่ถึงเลย'))->>'status';
do $$ begin perform public.report_group_problem('11111111-0000-0000-0000-000000000001', null, 'ซ้ำอีกครั้ง'); insert into r values ('b reports again','ALLOWED (bad)'); exception when others then insert into r values ('b reports again', sqlerrm); end $$;
-- a confirms receipt, then cannot report
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into r select 'a confirms', (public.confirm_group_receipt('11111111-0000-0000-0000-000000000001'))->>'received';
do $$ begin perform public.report_group_problem('11111111-0000-0000-0000-000000000001', null, 'เปลี่ยนใจ'); insert into r values ('a reports after receipt','ALLOWED (bad)'); exception when others then insert into r values ('a reports after receipt', sqlerrm); end $$;
-- non-admin cannot resolve
do $$ begin perform public.admin_resolve_dispute((select id from public.group_disputes limit 1), 'released', 'ok'); insert into r values ('member resolves','ALLOWED (bad)'); exception when others then insert into r values ('member resolves', sqlerrm); end $$;
-- b confirms receipt after reporting: settles the report
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into r select 'b confirms after report', (public.confirm_group_receipt('11111111-0000-0000-0000-000000000001'))->>'received';
insert into r select 'dispute now', status from public.group_disputes;
insert into r select 'summary owed', owed_satang::text from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
select * from r;

rollback;

-- 3. Closing finished groups (needs 20261120220000_close_finished_groups.sql)
begin;
create temp table out(step text, held bigint, releasable bigint, owed bigint) on commit drop;
-- owner o, members a and b, both paid 100.00 (10000 satang), verified
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA group', 'link', 3, 30000, 0, 'seat_v3');
insert into public.group_payment_reports (group_id, user_id, revision, amount_satang, status, verified_at, verified_by)
values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c'),
       ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b',1,10000,'verified',now(),'00000000-0000-0000-0000-00000000000c');
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
insert into r select 'finished: paid, not shipped', private.group_finished('11111111-0000-0000-0000-000000000001')::text;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000001'); insert into r values ('owner closes too early','ALLOWED (bad)'); exception when others then insert into r values ('owner closes too early', sqlerrm); end $$;
insert into public.group_shipments (group_id, shipped_at, shipped_by) values ('11111111-0000-0000-0000-000000000001', now() - interval '8 days', '00000000-0000-0000-0000-00000000000c');
insert into r select 'finished: received, owner not paid (want true)',private.group_finished('11111111-0000-0000-0000-000000000001')::text;
-- a buyer who has not paid keeps the group open (needs 20270102170000_close_after_receipts.sql)
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000d');
insert into public.group_members (group_id, user_id, display_name) values ('11111111-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000d', 'd');
insert into r select 'finished: one buyer unpaid (want false)', private.group_finished('11111111-0000-0000-0000-000000000001')::text;
delete from public.group_members where user_id = '00000000-0000-0000-0000-00000000000d';
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000001'); insert into r values ('member closes','ALLOWED (bad)'); exception when others then insert into r values ('member closes', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into r select 'owner closes before payout', (public.close_group('11111111-0000-0000-0000-000000000001'))->>'closed';
insert into r select 'still owed after closing (want 19600)', owed_satang::text from private.group_payout_summary('11111111-0000-0000-0000-000000000001');
do $$ begin insert into public.group_members (group_id, user_id, display_name) values ('11111111-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'b'); insert into r values ('join closed group','ALLOWED (bad)'); exception when others then insert into r values ('join closed group', sqlerrm); end $$;
insert into public.group_members (group_id, user_id, display_name) select '11111111-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'a' where false;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin perform public.hide_group_for_me('11111111-0000-0000-0000-000000000001'); insert into r values ('non-member hides','ALLOWED (bad)'); exception when others then insert into r values ('non-member hides', sqlerrm); end $$;
select * from r;

rollback;

-- 4. Removing members (needs 20261120230000_kick_member_when_ready.sql)
begin;
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode, status, total_satang)
values ('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA kick', 'link', 3, 30000, 0, 'seat_v3', 'ready', 30000);
insert into public.group_members (group_id, user_id, display_name) values
 ('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000c','owner'),
 ('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000a','a'),
 ('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000b','b');
insert into public.group_payment_reports (group_id, user_id, revision, amount_satang, status)
values ('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000a',1,10000,'reported');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000a', gen_random_uuid()); insert into r values ('kick member who paid','ALLOWED (bad)'); exception when others then insert into r values ('kick member who paid', sqlerrm); end $$;
insert into r select 'kick unpaid member while ready', public.remove_group_member('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000b', gen_random_uuid())::text;
insert into r select 'status after kick', status from public.groups where id = '11111111-0000-0000-0000-000000000002';
insert into r select 'members left', count(*)::text from public.group_members where group_id = '11111111-0000-0000-0000-000000000002';
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000c', gen_random_uuid()); insert into r values ('member kicks owner','ALLOWED (bad)'); exception when others then insert into r values ('member kicks owner', sqlerrm); end $$;
select * from r;

rollback;

-- 5. The plan limit counts groups run at the same time (needs 20270102180000_closed_groups_free_plan_slot.sql)
begin;
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
create or replace function pg_temp.open_group(n text) returns text language plpgsql as $$
begin
  return 'created ' || (public.create_group_from_form(gen_random_uuid(), n, array['ของใช้ทั่วไป'], '[]'::jsonb, 'public', 3, 0, 9000,
    '{"type":"physical","category":"ของใช้ทั่วไป","title":"QA item"}'::jsonb,
    jsonb_build_object('minimumMembers', 2, 'closesAt', (current_date + 7)::text)) is not null)::text;
exception when others then return sqlerrm;
end $$;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000c');
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000c', 'owner') on conflict (id) do update set display_name = excluded.display_name;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into r select 'free: group 1 (want created)', pg_temp.open_group('one');
insert into r select 'free: group 2 (want created)', pg_temp.open_group('two');
insert into r select 'free: group 3 (want group_limit_reached)', pg_temp.open_group('three');
update public.groups set closed_at = now(), closed_by = owner_id where name = 'one' and owner_id = '00000000-0000-0000-0000-00000000000c';
insert into r select 'after closing one (want created)', pg_temp.open_group('four');
insert into r select 'full again (want group_limit_reached)', pg_temp.open_group('five');
select public.delete_group((select id from public.groups where name = 'two' and owner_id = '00000000-0000-0000-0000-00000000000c'), gen_random_uuid());
insert into r select 'after deleting one (want created)', pg_temp.open_group('six');
insert into r select 'full once more (want group_limit_reached)', pg_temp.open_group('seven');
select * from r;

rollback;

-- 6. Pickup groups pay in person: no slip (needs 20270102190000_pickup_pays_in_person.sql)
begin;
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d');
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode, status, total_satang, details)
values ('11111111-0000-0000-0000-000000000006','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA pickup', 'link', 3, 30000, 0, 'seat_v3', 'ready', 30000, '{"deliveryMethod":"pickup"}');
insert into public.group_members (group_id, user_id, display_name) values
 ('11111111-0000-0000-0000-000000000006','00000000-0000-0000-0000-00000000000c','owner'), ('11111111-0000-0000-0000-000000000006','00000000-0000-0000-0000-00000000000a','a'), ('11111111-0000-0000-0000-000000000006','00000000-0000-0000-0000-00000000000b','b');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('a confirms before a meeting (want payment_not_verified)','ok'); exception when others then insert into r values ('a confirms before a meeting (want payment_not_verified)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.set_group_meetup('11111111-0000-0000-0000-000000000006', 'BTS Siam', now() + interval '1 day'); insert into r values ('owner sets meeting (want ok)','ok'); exception when others then insert into r values ('owner sets meeting (want ok)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('a confirms before agreeing (want payment_not_verified)','ok'); exception when others then insert into r values ('a confirms before agreeing (want payment_not_verified)', sqlerrm); end $$;
do $$ begin perform public.answer_group_meetup('11111111-0000-0000-0000-000000000006', 'agreed'); insert into r values ('a agrees (want ok)','ok'); exception when others then insert into r values ('a agrees (want ok)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('outsider confirms (want payment_not_verified)','ok'); exception when others then insert into r values ('outsider confirms (want payment_not_verified)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('owner confirms (want payment_not_verified)','ok'); exception when others then insert into r values ('owner confirms (want payment_not_verified)', sqlerrm); end $$;
insert into r select 'finished: nobody received (want false)', private.group_finished('11111111-0000-0000-0000-000000000006')::text;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('a confirms without paying (want ok)','ok'); exception when others then insert into r values ('a confirms without paying (want ok)', sqlerrm); end $$;
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('a confirms again (want ok)','ok'); exception when others then insert into r values ('a confirms again (want ok)', sqlerrm); end $$;
do $$ begin perform public.answer_group_meetup('11111111-0000-0000-0000-000000000006', 'declined'); insert into r values ('a refuses after receipt (want already_received)','ok'); exception when others then insert into r values ('a refuses after receipt (want already_received)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.set_group_meetup('11111111-0000-0000-0000-000000000006', 'BTS Siam', now() + interval '1 day'); insert into r values ('owner changes meeting (want meetup_started)','ok'); exception when others then insert into r values ('owner changes meeting (want meetup_started)', sqlerrm); end $$;
insert into r select 'finished: b has not answered (want false)', private.group_finished('11111111-0000-0000-0000-000000000006')::text;
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000006'); insert into r values ('owner closes too early (want group_not_finished)','ok'); exception when others then insert into r values ('owner closes too early (want group_not_finished)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin perform public.answer_group_meetup('11111111-0000-0000-0000-000000000006', 'agreed'); insert into r values ('b agrees (want ok)','ok'); exception when others then insert into r values ('b agrees (want ok)', sqlerrm); end $$;
insert into r select 'finished: b agreed only (want false)', private.group_finished('11111111-0000-0000-0000-000000000006')::text;
update public.group_meetups set meet_at = now() - interval '8 days' where group_id = '11111111-0000-0000-0000-000000000006';
insert into r select 'finished: 7 days after the meeting (want true)', private.group_finished('11111111-0000-0000-0000-000000000006')::text;
update public.group_meetups set meet_at = now() where group_id = '11111111-0000-0000-0000-000000000006';
insert into public.group_payment_reports (group_id, user_id, revision, amount_satang, status) values ('11111111-0000-0000-0000-000000000006','00000000-0000-0000-0000-00000000000b',1,10000,'reported');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('b confirms while a slip is checked (want payment_not_verified)','ok'); exception when others then insert into r values ('b confirms while a slip is checked (want payment_not_verified)', sqlerrm); end $$;
delete from public.group_payment_reports where group_id = '11111111-0000-0000-0000-000000000006';
do $$ begin perform public.answer_group_meetup('11111111-0000-0000-0000-000000000006', 'declined'); insert into r values ('b refuses (want ok)','ok'); exception when others then insert into r values ('b refuses (want ok)', sqlerrm); end $$;
insert into r select 'finished: a received, b refused (want true)', private.group_finished('11111111-0000-0000-0000-000000000006')::text;
insert into r select 'money owed (want 0)', owed_satang::text from private.group_payout_summary('11111111-0000-0000-0000-000000000006');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000006'); insert into r values ('owner closes (want ok)','ok'); exception when others then insert into r values ('owner closes (want ok)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.confirm_group_receipt('11111111-0000-0000-0000-000000000006'); insert into r values ('a confirms in a closed group (want payment_not_verified)','ok'); exception when others then insert into r values ('a confirms in a closed group (want payment_not_verified)', sqlerrm); end $$;
select * from r;

rollback;

-- 7. Monthly: empty the group in its last round, then close (needs 20270102200000_empty_group_in_last_round.sql)
begin;
create temp table r(step text, result text) on commit drop;
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); $$;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d'),('00000000-0000-0000-0000-00000000000e');
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000e','e') on conflict do nothing;
insert into public.groups (id, owner_id, request_id, listing_id, name, visibility, capacity, product_satang, delivery_per_member_satang, pricing_mode, status, total_satang, billing_mode, cycle_anchor)
values ('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000c', gen_random_uuid(), 'p1', 'QA monthly', 'public', 4, 40000, 0, 'seat_v3', 'ready', 40000, 'monthly', now() - interval '1 day');
insert into public.group_members (group_id, user_id, display_name) values ('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000c','c'), ('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000a','a'), ('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000b','b'), ('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000d','d');
select private.open_group_cycle('11111111-0000-0000-0000-000000000007', 1);
update public.group_cycle_members set payment_status = 'verified', confirmed_at = now(), reported_at = now(), verified_at = now(), verified_by = user_id where user_id = '00000000-0000-0000-0000-00000000000a' and cycle_id in (select id from public.group_cycles where group_id = '11111111-0000-0000-0000-000000000007');
update public.group_cycle_members set payment_status = 'reported', confirmed_at = now(), reported_at = now() where user_id = '00000000-0000-0000-0000-00000000000b' and cycle_id in (select id from public.group_cycles where group_id = '11111111-0000-0000-0000-000000000007');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000a', gen_random_uuid()); insert into r values ('normal round: kick a who paid (want member_has_paid)','ok'); exception when others then insert into r values ('normal round: kick a who paid (want member_has_paid)', sqlerrm); end $$;
update public.group_cycle_members set received_at = now() where user_id = '00000000-0000-0000-0000-00000000000a';
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000a', gen_random_uuid()); insert into r values ('normal round: kick a who paid and received (want member_has_paid)','ok'); exception when others then insert into r values ('normal round: kick a who paid and received (want member_has_paid)', sqlerrm); end $$;
update public.group_cycle_members set received_at = null where user_id = '00000000-0000-0000-0000-00000000000a';
do $$ begin perform public.end_group_after_cycle('11111111-0000-0000-0000-000000000007', 1); insert into r values ('owner sets round 1 as the last (want ok)','ok'); exception when others then insert into r values ('owner sets round 1 as the last (want ok)', sqlerrm); end $$;
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000a', gen_random_uuid()); insert into r values ('last round: kick a, paid but not received (want member_not_received)','ok'); exception when others then insert into r values ('last round: kick a, paid but not received (want member_not_received)', sqlerrm); end $$;
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000b', gen_random_uuid()); insert into r values ('last round: kick b, slip being checked (want member_slip_pending)','ok'); exception when others then insert into r values ('last round: kick b, slip being checked (want member_slip_pending)', sqlerrm); end $$;
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000d', gen_random_uuid()); insert into r values ('last round: kick d, never paid (want ok)','ok'); exception when others then insert into r values ('last round: kick d, never paid (want ok)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
do $$ begin perform public.join_group('11111111-0000-0000-0000-000000000007', gen_random_uuid()); insert into r values ('someone new joins in the last round (want group_closed)','ok'); exception when others then insert into r values ('someone new joins in the last round (want group_closed)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000b', gen_random_uuid()); insert into r values ('a kicks b (want owner_only)','ok'); exception when others then insert into r values ('a kicks b (want owner_only)', sqlerrm); end $$;
do $$ begin perform public.confirm_cycle_receipt('11111111-0000-0000-0000-000000000007', 1); insert into r values ('a confirms (want ok)','ok'); exception when others then insert into r values ('a confirms (want ok)', sqlerrm); end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000a', gen_random_uuid()); insert into r values ('last round: kick a, paid and received (want ok)','ok'); exception when others then insert into r values ('last round: kick a, paid and received (want ok)', sqlerrm); end $$;
insert into r select 'finished: b still in (want false)', private.group_finished('11111111-0000-0000-0000-000000000007')::text;
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000007'); insert into r values ('close while b is in (want group_not_finished)','ok'); exception when others then insert into r values ('close while b is in (want group_not_finished)', sqlerrm); end $$;
update public.group_cycle_members set payment_status = 'verified', confirmed_at = now(), reported_at = now(), verified_at = now(), verified_by = user_id where user_id = '00000000-0000-0000-0000-00000000000b' and cycle_id in (select id from public.group_cycles where group_id = '11111111-0000-0000-0000-000000000007');
insert into public.group_disputes (group_id, cycle_number, user_id, reason) values ('11111111-0000-0000-0000-000000000007',1,'00000000-0000-0000-0000-00000000000b','ใช้ไม่ได้');
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000b', gen_random_uuid()); insert into r values ('last round: kick b with an open problem (want member_not_received)','ok'); exception when others then insert into r values ('last round: kick b with an open problem (want member_not_received)', sqlerrm); end $$;
update public.group_disputes set status = 'refunded' where group_id = '11111111-0000-0000-0000-000000000007';
do $$ begin perform public.remove_group_member('11111111-0000-0000-0000-000000000007','00000000-0000-0000-0000-00000000000b', gen_random_uuid()); insert into r values ('last round: kick b after a refund (want ok)','ok'); exception when others then insert into r values ('last round: kick b after a refund (want ok)', sqlerrm); end $$;
insert into r select 'finished: only the owner left (want true)', private.group_finished('11111111-0000-0000-0000-000000000007')::text;
insert into r select 'money: gross, held, owed (want 10000 0 9800)', concat_ws(' ', gross_satang, held_satang, owed_satang) from private.group_payout_summary('11111111-0000-0000-0000-000000000007');
do $$ begin perform public.close_group('11111111-0000-0000-0000-000000000007'); insert into r values ('owner closes before the month ends (want ok)','ok'); exception when others then insert into r values ('owner closes before the month ends (want ok)', sqlerrm); end $$;
insert into r select 'owed after closing (want 9800)', owed_satang::text from private.group_payout_summary('11111111-0000-0000-0000-000000000007');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
do $$ begin perform public.join_group('11111111-0000-0000-0000-000000000007', gen_random_uuid()); insert into r values ('someone joins the closed group (want group_closed)','ok'); exception when others then insert into r values ('someone joins the closed group (want group_closed)', sqlerrm); end $$;
select * from r;

rollback;
