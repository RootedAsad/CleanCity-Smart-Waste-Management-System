# CleanCity backend, Step 2

## Setup
1. Copy `.env.example` to `.env`.
2. Add your MongoDB Atlas URI and a long random JWT secret. Do not commit `.env`.
3. Run `npm install`.
4. Run `npm run dev`.

The API starts on `http://localhost:5000` and waits for MongoDB to connect.

## Routes
- `GET /` API status
- `GET /api/health` API and database status
- `POST /api/auth/register` create citizen account
- `POST /api/auth/login` login
- `GET /api/auth/me` current user, requires `Authorization: Bearer <token>`
- `GET /api/auth/admin-check` admin-only test endpoint
- `GET /api/auth/staff-check` collection staff or admin test endpoint

Public registration always creates a `citizen`. It intentionally ignores any `role` sent in the request, so a public user cannot register as admin.

## Create the first admin
Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`. Use a strong unique password of at least 12 characters, then run `npm run create-admin` once. Remove or blank those admin setup values from `.env` after the admin is created.

## Notes
- Never share `.env`, database credentials, or JWT secrets.
- Do not commit `.env`.
- This step implements authentication and role checks. Waste complaint CRUD, schedules, notifications, and AI are later roadmap steps.
