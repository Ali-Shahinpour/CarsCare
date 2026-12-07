# CarCare Companion — cPanel Deployment

## 1. MySQL
Create a MySQL database and user in cPanel. Create the database/user in cPanel, select that database in phpMyAdmin, then import `database/schema.sql`.

## 2. PHP API
Upload the `api/` directory to the public web root so it is available at `https://carscare.ir/api/`.

Copy `api/config/config.example.php` to `api/config/config.php` and fill in the cPanel MySQL database name, user and password. Keep this file server-only. PHP 8.3 and PDO MySQL must be enabled.

## 3. Frontend
Run `npm install` and `npm run build` locally (or use the prebuilt `deploy/public_html/`). Upload the contents of `dist/` to the public web root together with `api/` and the root `.htaccess`.

The root `.htaccess` sends `/api/*` to PHP and all other application routes to `index.html` for TanStack Router.

## 4. HTTPS
Keep SSL enabled. The API uses a Secure, HttpOnly, SameSite=Lax session cookie. Do not serve the application over plain HTTP.

## 5. Password reset email
The API uses PHP `mail()` for reset emails. On cPanel, configure the domain email/DNS correctly. If the host requires authenticated SMTP instead of PHP mail, replace the small mail-sending section in `api/auth/index.php` with the host's approved SMTP provider.

## 6. Optional cron
For cleanup, add a daily cPanel Cron Job:

```sql
DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP();
DELETE FROM password_reset_tokens WHERE expires_at < UTC_TIMESTAMP();
```

## 7. Smoke tests
After deployment:

- `GET https://carscare.ir/api/health`
- Register a new account.
- Login/logout.
- Edit profile and password.
- Create/edit/delete a vehicle.
- Create/edit/delete a maintenance record.
- Create/complete/edit/delete a reminder.
- Request a password reset.
- Open a direct application route and refresh it to verify the SPA rewrite.

## 8. Plans, payments and SMS
See `SETUP_PLANS_FA.md` (migration `database/migrations/002_plans_payments_sms.sql`, admin role, cron, SMS settings).
