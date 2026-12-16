-- Security audit fixes (2026-12-16).

-- ============================================================ chat sender name
-- sender_name came from the browser, so a group member could post (and push) as
-- "แอดมินหารของ" or as another member. The server now sets it from the sender's profile.
create or replace function private.set_message_sender_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select left(nullif(btrim(p.display_name), ''), 70) into v_name
  from public.profiles p where p.id = new.sender_id;
  new.sender_name := coalesce(v_name, 'สมาชิก');
  return new;
end;
$$;
revoke all on function private.set_message_sender_name() from public, anon, authenticated;

drop trigger if exists set_message_sender_name on public.group_messages;
create trigger set_message_sender_name
  before insert on public.group_messages
  for each row execute function private.set_message_sender_name();
-- (The browser may still send sender_name; the trigger overwrites it, so older cached
-- versions of the app keep working.)

-- ============================================================ push devices
-- 1) Only real browser push services, so push-send never POSTs to an arbitrary URL.
-- 2) A device already on another account moves only when the caller also holds that
--    browser's keys (the same browser re-subscribing). Knowing just the endpoint is no longer
--    enough to take over someone else's notifications.
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_host text := lower(substring(p_endpoint from '^https://([^/:?#]+)'));
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;
  if v_host is null or not (
       v_host in ('fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com')
       or v_host like '%.push.apple.com'
       or v_host like '%.notify.windows.com'
       or v_host like '%.push.services.mozilla.com'
     ) then
    raise exception 'PUSH_ENDPOINT_NOT_ALLOWED' using errcode = '22023';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_user, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        last_seen_at = now()
    where public.push_subscriptions.user_id = excluded.user_id
       or (public.push_subscriptions.p256dh = excluded.p256dh
           and public.push_subscriptions.auth = excluded.auth);

  -- At most 10 devices per account: drop the ones not seen for longest.
  delete from public.push_subscriptions
  where id in (
    select id from public.push_subscriptions
    where user_id = v_user
    order by last_seen_at desc
    offset 10
  );
end;
$$;
revoke all on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
