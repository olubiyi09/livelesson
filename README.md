# LiveLesson web app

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
| `BETTER_AUTH_URL` | The address of the app, e.g. `http://localhost:3000`. Required in production: links in emails, texts and the Paystack return address are built from it, never from request headers |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google OAuth client (below) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Support number, e.g. `2348031234567`. Until set, WhatsApp buttons open the Help page |
| `NEXT_PUBLIC_CATCHUP_URL` | The CatchUp Edu website. Until set, its page says "coming soon" |
| `PAYSTACK_SECRET_KEY` | Paystack secret key (`sk_test_…` while testing). Until set, development uses a test payment page |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook signing secret (`whsec_…`). Two, comma-separated, while rotating. Once set, only the current signed and timestamped `Paystack-Signature` header is accepted (see below) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email through Resend. Until set, development prints emails in the terminal; production sends nothing and prints nothing |
| `CLIENT_IP_HEADER` | Optional. The header your host sets to the visitor's real IP (e.g. `cf-connecting-ip` behind Cloudflare). Default: `x-real-ip`, then the first address in `x-forwarded-for`. Rate limits use it |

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

1. Open <https://console.cloud.google.com>, then create a project (e.g. "LiveLesson").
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
  `https://<your-site>/api/paystack/webhook`. **Only the webhook marks a
  payment paid**: the page students return to shows "Confirming your payment"
  and updates by itself when the webhook arrives. So to test real Paystack
  payments locally, Paystack must be able to reach your webhook (deploy, or use
  a tunnel such as ngrok); without a key, the `/pay/test` page marks payments
  paid instead.
- Webhook signatures: generate a signing secret in the Paystack dashboard and
  set `PAYSTACK_WEBHOOK_SECRET`. Until it is set, the older
  `X-Paystack-Signature` (signed with `PAYSTACK_SECRET_KEY`, no replay
  protection) is still accepted; setting the secret turns the old check off.
- There is one subscription, the **All-in-One package**: every exam (JAMB,
  WAEC, NECO, GCE) and every subject. An active subscription sees every class
  and note. The admin sets its name, price, length and "Show to students" on
  `/admin/subscription`; until then students see "Price coming soon" and
  cannot pay. Classes keep their exam tags so students can filter the timetable.
- Classes are **weekly**: the admin sets a class for a day of the week, a time
  and a length ("every Monday, 5:00 pm, 1 hour") on `/admin/timetable`, and it
  repeats every week until it is deleted. New classes are drafts until the
  admin clicks "Publish timetable". Students see each week's meeting with its
  date ("Today 5:00 pm"); see `src/lib/classes.ts`.
- `NEXT_PUBLIC_CATCHUP_URL`: the CatchUp Edu website. Until it is set, the
  CatchUp Edu page says the link is coming soon.
- `npm run seed-dev` sets up the All-in-One package at ₦15,000 if it is not set up yet, weekly
  sample classes (one on today's weekday, starting about 10 minutes from now) and notes. Run it again for a
  fresh timetable; it replaces only what it added before. Do not run it against
  the production database.

## Admin area and email

Admins log in at `/staff/login` and land on `/admin` (overview, students,
teachers, subjects, timetable, subscription, payments, announcements). Make the
first admin with `npm run create-staff -- --email you@example.com --name "Your Name" --role admin`;
after that, teachers are added from the admin Teachers page.

Email (sign-in codes, teacher invites, announcements) goes through
[Resend](https://resend.com) when `RESEND_API_KEY` and `EMAIL_FROM` are set
(`EMAIL_FROM` must use a domain verified in Resend). Until then emails are
printed in the terminal, and the admin sees a new teacher's temporary password
on screen to pass on. In development each unsent email is also saved as HTML
in `web/.data/emails/` (the terminal prints the path), so you can open it in a
browser and see the design. The designs are in `src/lib/email/templates.ts`.

## Class reminders and receipts

- **Receipts** are emailed once, when a payment is marked paid (Paystack webhook,
  or the test payment page in development).
- **Class reminders** go out 30 minutes before class to students with an active
  subscription who turned that class's reminder on (it also turns on the first
  time they join the class). Students can turn each class, or all reminders, off.
- Something must call `/api/cron/reminders` **every 5 minutes** with the header
  `Authorization: Bearer <CRON_SECRET>` (`CRON_SECRET` is in `.env.local`; use a
  new value in production). Each student gets one email per class, even if it
  runs more often. Options: Vercel Cron (every 5 minutes needs the Pro plan; it
  sends the header itself), or a free scheduler such as cron-job.org or GitHub
  Actions. To try it locally:

  ```bash
  curl -H "Authorization: Bearer $(grep ^CRON_SECRET= .env.local | cut -d= -f2)" http://localhost:3000/api/cron/reminders
  ```

## Teacher and admin accounts

Students sign up themselves. Teachers and admins cannot: an admin creates
their account, and they log in at `/staff/login` with email and password.

```bash
npm run create-staff -- --email ade@example.com --name "Mr. Adebayo" --role teacher
npm run create-staff -- --email you@example.com --name "Your Name" --role admin
```

It prints a temporary password and, when email is set up, emails it to them.
It works for 7 days (`TEMP_PASSWORD_DAYS` in `src/lib/auth/roles.ts`); on
first log-in they choose their own. Running it again for the same email gives a new temporary password
(for "Forgot your password?") and logs them out everywhere. With
`MONGODB_URI` empty it uses the local development database, so `npm run dev`
must be running.

### Teacher area (`/staff`)

After logging in, teachers land on `/staff`:

- **Dashboard**: next class, classes that need a link or notes, what is coming up.
- **Timetable** (`/staff/timetable`): their weekly classes. They add each class's
  meeting link (used every week) and can ask for a new class time; the admin
  approves it on the admin timetable.
- **Class notes** (`/staff/notes`): upload the PDF from a class (up to 10 MB,
  `MAX_NOTE_BYTES` in `src/lib/notes/files.ts`). Files are stored in MongoDB
  (GridFS bucket `note_files`) and served from `/api/notes/<id>` only to staff
  and students with an active subscription. On MongoDB Atlas's free tier
  (512 MB) that is room for a few hundred typical PDFs.
- **My students** (`/staff/students`): students who tapped Join for one of the
  teacher's classes in the last 90 days, with their emails to copy.

Teachers only see and change their own classes, notes and requests. The admin
gives a teacher their subjects on the Teachers page; a teacher without subjects
cannot ask for class times.

## How sign-in works

- **Students:** Google or a 6-digit email code → profile (step 1) → under 18:
  parent's phone number (step 2) → dashboard. Under-18s can look around the
  dashboard before the parent confirms, but not pay or join classes.
- **Teachers and admins:** `/staff/login` → choose own password the first time → `/staff`.
  Only their password works: an email code or Google never signs in a staff
  account. Staff sessions last 12 hours. Choosing their own password ends
  their other sessions.

Security notes:

- Every page, Server Action and Route Handler checks the session itself.
  `src/proxy.ts` only looks for a session cookie to skip rendering for
  signed-out visitors; it is not access control.
- `/api/auth/*` only answers the Google callback and Better Auth's error page.
  Every other sign-in step runs through Server Actions, which apply the rate
  limits in `src/lib/rate-limit.ts` (stored in the `rate_limits` collection).
  Open a new Better Auth endpoint by adding it to `OPEN_PATHS` in
  `src/app/api/auth/[...all]/route.ts`.
- Rate limits: staff log-in 10 tries per account and 20 per IP per 15 minutes;
  email codes 6 per address per hour and 10 per IP per 15 minutes; code checks
  30 per IP per 15 minutes; consent texts 5 per student (and per link) a day;
  payment starts 10 per student an hour.
- SMS is still a mock. In production, sending a parent consent text fails with
  "We cannot send text messages just now" until a provider is added in
  `src/lib/auth/notify.ts` (`isSmsConfigured` and `sendSms`).

- `src/lib/auth/auth.ts`: Better Auth setup (Google, email codes, staff passwords, MongoDB).
- `src/lib/auth/roles.ts`: student / teacher / admin, stored on Better Auth's `user` record.
- `src/lib/auth/staff.ts`: staff log-in and setting their own password.
- `src/app/api/auth/[...all]/route.ts`: the Better Auth endpoints that are open over HTTP (the Google callback).
- `src/app/auth/continue/route.ts`: where Google sends people back. Sends them to their next sign-up step.
- `src/lib/auth/users.ts`: the signed-in user, where each user goes next, and parent consent.
- `src/lib/auth/notify.ts`: email (Resend) and SMS sending. SMS prints to the terminal in development; swap in Termii.

Collections: Better Auth uses `user`, `session`, `account` and `verification`.
LiveLesson adds `profiles`, `guardian_consents`, `otp_sends` and `rate_limits`.
