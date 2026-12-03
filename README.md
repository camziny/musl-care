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

## Emergency/backup caregiving

Families book a vetted caregiver on short notice at `/emergency` for a flat fee. The fee is held on their card and captured when the job is complete. Caregivers manage vetting, payouts and availability at `/caregivers/me/emergency`. Admins review vetting at `/admin/caregivers`. Business rules (fee, timeouts, booking window) live in `src/lib/emergency/config.ts`.

Without the Stripe and Twilio variables below, the feature runs in dev mode: no card is held and texts are logged to the console. Booking is refused on the production deployment until Stripe is configured.

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe Connect (Express) payments |
| `STRIPE_WEBHOOK_SECRET` | Verifies `POST /api/webhooks/stripe` (events: `checkout.session.completed`, `checkout.session.expired`, `account.updated`, `charge.refunded`, `charge.dispute.created`) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Outgoing texts. Set the number's incoming-message webhook to `POST /api/webhooks/twilio` |
| `CRON_SECRET` | Protects `/api/cron/emergency`, which must be called about once a minute with `Authorization: Bearer $CRON_SECRET` |
| `NEXT_PUBLIC_APP_URL` | Absolute base URL for links in texts and Stripe redirects |
| `NEXT_PUBLIC_INTERVIEW_BOOKING_URL` | Calendly (or similar) link where caregivers book their Zoom interview |

Vercel Cron can only run every minute on the Pro plan. On Hobby, use an external scheduler such as Upstash QStash to call the cron route.
