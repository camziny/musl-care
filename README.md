# AyaCare

A platform for connecting Muslim families with trusted, background-checked caregivers who share their cultural and religious values.

## Mission

AyaCare aims to foster harmonious and safe homes by providing a reliable way for the Muslim community to find compassionate and trustworthy caregivers. We understand the importance of finding professionals who not only have the right skills but also respect your values.

---

## Key Features

* **Cultural Alignment**: Connect with caregivers who understand and respect your family's values.
* **Verified Professionals**: Every caregiver undergoes thorough background checks to ensure trust and safety.
* **Specialized Care**: Find the right support for your needs, from childcare to elderly care.

---

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

* Node.js
* npm or yarn

### Installation

1.  Clone the repo
    ```sh
    git clone [https://github.com/your_username/ayacare.git](https://github.com/your_username/ayacare.git)
    ```
2.  Install NPM packages
    ```sh
    npm install
    ```
3.  Run the development server
    ```sh
    npm run dev
    ```

---

## Accounts and sign-in

Sign-in uses [Better Auth](https://www.better-auth.com) with email and password. The config is in `src/server/auth.ts`. Server code reads the signed-in user with `getSession()` or `requireUser()` from `src/server/session.ts`.

Better Auth stores its data in the `auth_user`, `auth_session`, `auth_account` and `auth_verification` tables. Signing up also creates a row in our `users` table, linked by `users.auth_user_id`.

Until `RESEND_API_KEY` is set, verification and password reset emails are printed to the server console, links included. Users can sign in without verifying their email.

| Variable | Purpose |
| --- | --- |
| `BETTER_AUTH_SECRET` | Signs sessions and tokens. Generate one with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | The app's base URL: `http://localhost:3000` locally, `https://ayah-care.vercel.app` on Vercel |
| `RESEND_API_KEY` | Sends email through Resend |
| `EMAIL_FROM` | Sender address for email, such as `AyaCare <hello@example.com>` |

### Roles

Every user has one role: `free` (the default), `premium`, `lux` or `admin`. Admins can open `/admin/caregivers` and `/admin/businesses`. To change a role, run this against the database the user signed up on:

```sh
pnpm auth:set-role someone@example.com admin
```

Sessions cache the role in a cookie for up to five minutes, so the change applies when that cache expires or the user signs in again.

---

## Emergency/backup caregiving

Families book a vetted caregiver on short notice at `/emergency` for a flat fee. The fee is held on their card and captured when the job is complete. Caregivers manage vetting, payouts and availability at `/caregivers/me/emergency`. Admins review vetting at `/admin/caregivers`. Business rules (fee, timeouts, booking window) live in `src/lib/emergency/config.ts`.

Without the Stripe and Twilio variables below, the feature runs in dev mode: no card is held and texts are logged to the console. Booking is refused on the production deployment until Stripe is configured.

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe Connect (Express) payments |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the platform webhook endpoint at `POST /api/webhooks/stripe` (events: `checkout.session.completed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.created`). Locally, use the secret `stripe listen` prints |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | Signing secret of a second endpoint at the same URL that listens to connected accounts (event: `account.updated`). Stripe sends connected-account events only to a Connect endpoint. Not needed locally |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Outgoing texts. Set the number's incoming-message webhook to `POST /api/webhooks/twilio` |
| `CRON_SECRET` | Protects `/api/cron/emergency`, which must be called about once a minute with `Authorization: Bearer $CRON_SECRET` |
| `NEXT_PUBLIC_APP_URL` | Absolute base URL for links in texts and Stripe redirects |
| `NEXT_PUBLIC_INTERVIEW_BOOKING_URL` | Calendly (or similar) link where caregivers book their Zoom interview |

To test webhooks locally, forward both kinds of event with one secret:

```sh
stripe listen \
  --events checkout.session.completed,checkout.session.expired,charge.refunded,charge.dispute.created,account.updated \
  --forward-to localhost:3000/api/webhooks/stripe \
  --forward-connect-to localhost:3000/api/webhooks/stripe
```

Vercel Cron can only run every minute on the Pro plan. On Hobby, use an external scheduler such as Upstash QStash to call the cron route.
