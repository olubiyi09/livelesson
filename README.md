# LessonLive web app

Next.js 16 · TypeScript · Tailwind v4 · MongoDB · Better Auth

## Run it

```bash
touch .env.local             # then fill it in (see Settings below)
npm install
npm run dev                  # http://localhost:3000
```

Email codes and parent text messages are not sent for real yet. They print
in the terminal running `npm run dev`, and in development the code also
shows on screen.

## Settings (`.env.local`)

| Name | What it is |
|---|---|
| `MONGODB_URI` | MongoDB connection string, including the database name, e.g. `…/lessonlive`. Optional in development (see below); required in production |
| `BETTER_AUTH_SECRET` | Random secret that signs sessions. `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | The address of the app, e.g. `http://localhost:3000` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google OAuth client (below) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Support number, e.g. `2348031234567`. Until set, WhatsApp buttons open the Help page |
| `NEXT_PUBLIC_CATCHUP_URL` | The CatchUp Edu website. Until set, its page says "coming soon" |
| `PAYSTACK_SECRET_KEY` | Paystack secret key (`sk_test_…` while testing). Until set, development uses a test payment page |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email through Resend. Until set, emails print in the terminal |

Restart `npm run dev` after changing `.env.local`.

### MongoDB

**In development you can leave `MONGODB_URI` empty.** `npm run dev` then
starts a local MongoDB by itself (port 27028, data kept in `web/.data/mongo`,
stops with the dev server). It looks for a `mongod` program in
`~/.cache/mongodb-binaries`, Homebrew or `/usr/local/bin`, or at the path in
`MONGOD_BINARY`. To start over with no users, stop the dev server and delete
`web/.data/mongo`.

For a shared or production database, pick one:

- **MongoDB Atlas (free tier, recommended):** create a cluster at
  <https://cloud.mongodb.com>, add a database user, allow your IP address
  under *Network Access*, then use *Connect → Drivers* to copy the
  connection string. Add `/lessonlive` before the `?` for the database name.
- **On your computer with Docker:**
  ```bash
  docker run -d --name lessonlive-mongo -p 27017:27017 -v lessonlive-mongo:/data/db mongo:8
  ```
  then `MONGODB_URI=mongodb://localhost:27017/lessonlive`.

The app creates its collections by itself on first use.

### Google sign-in

1. Open <https://console.cloud.google.com>, then create a project (e.g. "LessonLive").
2. **APIs & Services → OAuth consent screen:** choose *External*, fill in
   the app name, support email and developer email. While testing, add your
   own Gmail address under *Test users*.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID:**
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
4. Copy the client ID and secret into `.env.local`.

When the site goes live, add the real domain to both lists, e.g.
`https://lessonlive.ng` and `https://lessonlive.ng/api/auth/callback/google`,
then publish the consent screen.

## Payments, CatchUp Edu and sample data

- `PAYSTACK_SECRET_KEY`: your Paystack secret key (`sk_test_...` while testing).
  Without it, development uses a test payment page at `/pay/test` so you can
  try subscribing without money; production shows "Payments are not set up yet".
  In the Paystack dashboard, set the webhook URL to
  `https://<your-site>/api/paystack/webhook`.
- `NEXT_PUBLIC_CATCHUP_URL`: the CatchUp Edu website. Until it is set, the
  CatchUp Edu page says the link is coming soon.
- `npm run seed-dev` adds sample packages (with sample prices), a week of
  classes (one starts about 10 minutes from now) and notes. Run it again for a
  fresh timetable; it replaces only what it added before. Do not run it against
  the production database.

## Admin area and email

Admins log in at `/staff/login` and land on `/admin` (overview, students,
teachers, subjects, timetable, packages, payments, announcements). Make the
first admin with `npm run create-staff -- --email you@example.com --name "Your Name" --role admin`;
after that, teachers are added from the admin Teachers page.

Email (sign-in codes, teacher invites, announcements) goes through
[Resend](https://resend.com) when `RESEND_API_KEY` and `EMAIL_FROM` are set
(`EMAIL_FROM` must use a domain verified in Resend). Until then emails are
printed in the terminal, and the admin sees a new teacher's temporary password
on screen to pass on.

## Teacher and admin accounts

Students sign up themselves. Teachers and admins cannot: an admin creates
their account, and they log in at `/staff/login` with email and password.

```bash
npm run create-staff -- --email ade@example.com --name "Mr. Adebayo" --role teacher
npm run create-staff -- --email you@example.com --name "Your Name" --role admin
```

It prints a temporary password. Send it to them; on first log-in they choose
their own. Running it again for the same email gives a new temporary password
(for "Forgot your password?") and logs them out everywhere. With
`MONGODB_URI` empty it uses the local development database, so `npm run dev`
must be running.

## How sign-in works

- **Students:** Google or a 6-digit email code → profile (step 1) → under 18:
  parent's phone number (step 2) → dashboard. Under-18s can look around the
  dashboard before the parent confirms, but not pay or join classes.
- **Teachers and admins:** `/staff/login` → choose own password the first time → `/staff`.

- `src/lib/auth/auth.ts`: Better Auth setup (Google, email codes, staff passwords, MongoDB).
- `src/lib/auth/roles.ts`: student / teacher / admin, stored on Better Auth's `user` record.
- `src/lib/auth/staff.ts`: staff log-in and setting their own password.
- `src/app/api/auth/[...all]/route.ts`: Better Auth's endpoints, including the Google callback.
- `src/app/auth/continue/route.ts`: where Google sends people back. Sends them to their next sign-up step.
- `src/lib/auth/users.ts`: the signed-in user, where each user goes next, and parent consent.
- `src/lib/auth/notify.ts`: email and SMS sending. Printing to the terminal for now; swap in Resend and Termii.

Collections: Better Auth uses `user`, `session`, `account` and `verification`.
LessonLive adds `profiles`, `guardian_consents` and `otp_sends`.
