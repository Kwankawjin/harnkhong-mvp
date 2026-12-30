# HarnKhong Admin

The `/admin` route is a separate, Supabase-authenticated dashboard. Its data access goes through `supabase/functions/admin-api`; the browser never receives a service-role key.

## Access rules

- Admin access is granted only by `app_metadata.role = "admin"` on the Supabase Auth user. Only the server can set `app_metadata` (Dashboard or service role), so a user cannot grant it to themselves.
- Every protected action re-reads the user from Auth and checks that role plus a confirmed email. There is no email allowlist and no automatic promotion on first login (removed 2026-12-16: an allowlist in this public repo let anyone who pre-registered an admin's address become admin once it was confirmed).
- To add an administrator: Dashboard → Authentication → Users → open the user → edit **App metadata** to `{"role": "admin"}` (or SQL: `update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = '...';`). The person signs out and back in to get a fresh token.
- To remove one, delete the `role` key the same way.
- Set `ADMIN_ALLOWED_ORIGINS` to the deployed HarnKhong origins (comma-separated) to restrict browser origins. If unset, CORS uses `*`; requests still require a valid user JWT and server-side admin checks.
- Passwords remain in Supabase Auth; do not add them to this repository or browser configuration.

## Deployment order

1. Reconcile the already-reported remote migration-history drift before applying any migrations. Do not use a full `db push` against the current remote state until that review is complete.
2. Apply the new `admin_payment_verifications` migration after the migration history is reconciled. It stores the verified order total, verifier, and timestamp; the database function checks the amount against the locked order total and changes the payment status atomically.
3. Configure `ADMIN_ALLOWED_ORIGINS` as an Edge Function secret.
4. Deploy `admin-api` with JWT verification enabled (`verify_jwt = true`).
5. Give the administrator account `app_metadata.role = "admin"`, confirm its email, then sign in at `/admin`.

The initial Payments view covers the existing `secondhand_orders` table. The remote database has no general `orders` or `payments` tables yet, so payments for group-buying orders are not represented as if they existed.
