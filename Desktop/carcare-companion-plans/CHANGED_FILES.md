# Changed / new files

New:
- api/lib/plans.php — plans, prices, limits, subscriptions (server-side enforcement)
- api/lib/sms.php — Melipayamak immediate REST SMS (no credentials in code)
- api/billing/index.php — plans, status, orders, payment declaration
- api/admin/index.php — admin payment review / activation
- api/cron/expire-subscriptions.php — CLI cron (expiry status, renewal SMS, cleanup)
- api/{billing,admin,cron}/.htaccess — deny direct access
- database/migrations/002_plans_payments_sms.sql — migration for existing DB
- src/lib/plan-intent.ts, src/lib/upgrade-toast.ts
- src/components/plan-picker.tsx, plan-banner.tsx, upgrade-card.tsx
- src/routes/_authenticated/checkout.tsx, billing.tsx, admin.tsx
- tests/api_plans_test.py — end-to-end API test
- SETUP_PLANS_FA.md — setup guide (Persian)

Modified:
- index.html — FIX: entry now /src/main.tsx (it pointed to an old prebuilt bundle, so new builds shipped old code)
- api/index.php, api/lib/bootstrap.php, api/auth/index.php, api/users/profile.php
- api/vehicles/index.php, api/services/index.php, api/reminders/index.php
- api/config/config.example.php, database/schema.sql, DEPLOYMENT.md
- src/lib/api.ts, src/router.tsx, src/routeTree.gen.ts
- src/routes/index.tsx, register.tsx, login.tsx, _authenticated/route.tsx, dashboard.tsx, reminders.tsx
- src/components/app-shell.tsx, vehicle-dialog.tsx, maintenance-dialog.tsx, reminder-dialog.tsx

Removed (stale build leftovers): assets/ (old bundle), build-output.txt, eslint-output.txt, tsc-output.txt

Not included on purpose: .env, api/config/config.php (your server's real DB password) — keep your existing one.
