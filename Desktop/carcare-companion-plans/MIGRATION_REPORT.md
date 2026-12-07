# CarCare Companion — Supabase → PHP 8.3 / MySQL Migration

## Result

The frontend has been converted to a static React/Vite application and all application data/authentication calls now go through `/api/*` on the same domain. Supabase client code, Supabase migrations, environment variables and the Supabase JavaScript dependency have been removed.

## Supabase audit

The original project used Supabase for:

- Email/password authentication: sign in, sign up, session restore, sign out, password update and password reset.
- Database: `profiles`, `vehicles`, `maintenance_records`, `maintenance_reminders`.
- Row-level ownership enforcement through Supabase RLS.
- No Supabase Storage usage was found.
- No Supabase Edge Function usage was found.
- No Supabase Realtime/channel usage was found.
- Supabase environment variables were present in `.env` and were removed.

## MySQL schema

- `users` — authentication identity and password hash.
- `profiles` — user profile information.
- `sessions` — hashed HttpOnly session tokens.
- `password_reset_tokens` — hashed, expiring password-reset tokens.
- `vehicles` — user vehicles.
- `maintenance_records` — vehicle service history.
- `maintenance_reminders` — date/mileage reminders.

All ownership relationships use foreign keys with cascading deletes where appropriate. Queries use PDO prepared statements.

## API

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### Profile

- `GET /api/profile`
- `PATCH /api/profile`

### Vehicles

- `GET /api/vehicles`
- `GET /api/vehicles/{id}`
- `POST /api/vehicles`
- `PATCH /api/vehicles/{id}`
- `DELETE /api/vehicles/{id}`

### Maintenance

- `GET /api/maintenance`
- `GET /api/maintenance?vehicle_id={id}`
- `POST /api/maintenance`
- `PATCH /api/maintenance/{id}`
- `DELETE /api/maintenance/{id}`

### Reminders

- `GET /api/reminders`
- `GET /api/reminders?vehicle_id={id}`
- `POST /api/reminders`
- `PATCH /api/reminders/{id}`
- `DELETE /api/reminders/{id}`

### Health

- `GET /api/health`

## Authentication design

The browser does not receive a persistent auth token in JavaScript. PHP creates a random session token, stores only its SHA-256 hash in MySQL, and sends the raw token as a `Secure`, `HttpOnly`, `SameSite=Lax` cookie. Passwords are hashed with Argon2id.

Mutating API requests are restricted by Origin when an Origin header is supplied, and CORS is limited to the production domains.

## Deployment

See `DEPLOYMENT.md` for the cPanel deployment procedure and `database/schema.sql` for the importable schema.

## Verification performed in this environment

- PHP syntax check passed for every PHP file.
- Full-text Supabase reference scan returned no Supabase references in source/config/package files.
- No mock/dummy/sample data was found in the application source.
- The production build could not be executed inside this environment because the uploaded project does not contain `node_modules` and external npm registry DNS/network access is unavailable here. The final project uses the standard `vite build` command; run `npm install` followed by `npm run build` in a normal network-enabled environment before deployment.
