# OLFi Admin Dashboard

Internal Next.js dashboard for OLFi operations.

## Role

Use this app for internal operational surfaces such as users, waitlist, banks, loans, offers, applications, analytics, notifications, and document/admin workflows.

This is separate from:

- `app/`: canonical mobile app.
- `web/`: public marketing site.
- Vercel `olfi-prototype`: prototype surface.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` unless another local app is already using that port.

## Deployment

The current Vercel project is still named `buyout-admin`. This is a legacy deployment name. Rename/relink only after reviewing project settings and environment variables.

## Guardrails

- Do not import mobile app code directly from `app/`.
- Do not treat `shared/repo` as a source of truth.
- Keep admin-only Supabase behavior in `admin/lib/` or admin app routes/actions.

### Administrator access

The admin panel requires a normal Supabase email/password login. Configure
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only
`SUPABASE_SERVICE_ROLE_KEY` in the deployment environment. Explicitly approved
existing administrator UUIDs go in server-only `OLFI_ADMIN_USER_IDS`, separated
by commas. A trusted `app_metadata.role` of `admin` is also accepted; editable
`user_metadata` never grants access. With neither configuration, ordinary
accounts are denied. Do not use a customer account as an administrator.

The session uses HttpOnly cookies and refreshes through `proxy.ts`. Every server
read and mutation verifies the user before the privileged client is used.
Signing out affects this browser session only. Run
`node scripts/check-admin-access.cjs`, `npm run lint`, `npx tsc --noEmit`, and
`npm run build` before deploying. Verify an approved administrator can sign in,
and an ordinary customer cannot access data or perform actions.

The owner-approved isolated demo deployment may set the server-only
`OLFI_ADMIN_DEMO_ACCESS=true` to keep admin access open. The flag must be the
exact string `true`; absent or any other value keeps authentication enforced.
This does not create users, assign roles, or fabricate an audit identity.
Do not enable this flag on an environment containing customer data.
