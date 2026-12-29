# Mitin Massage

Mitin Massage is a small Telegram Mini App for booking massage appointments through Telegram messanger. Telegram provides all authentication data needed to verify each user.

## What it does

- Shows the calendar with free appointment times.
- Lets clients book an available time and receive a confirmation in Telegram.
- Notifies the administrator when a new appointment is made.
- Lets clients cancel a booking with the button under the bot's confirmation; the master gets a message about it.
- Reminds clients about their booking 24 hours before it starts.
- Lets each master create appointment slots for several dates at once, with a chosen time range.
- Shows a few upcoming booked appointments in the master's area.
- Determines master access from the visitor's Telegram ID. Masters can switch to the client view to see the experience from the other side.
- Verifies `Telegram.WebApp.initData` on the API, except in development mode to make local testing easier.

## Built with

| Area | Technologies |
| --- | --- |
| Frontend | <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vuejs/vuejs-original.svg" alt="Vue.js" width="15" height="15" /> Vue 3, <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" alt="TypeScript" width="15" height="15" />  TypeScript, Vite, Vue Router, Pinia, PrimeVue |
| Backend | Node.js, Express, TypeScript, Zod |
| Services | Telegram Bot API / Web Apps, <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/firebase/firebase-original.svg" alt="Firebase" width="15" height="15" /> Firebase Admin SDK, Cloud Firestore |

## Project layout

```text
.
├── frontend/  # Telegram Web App and its interface
└── backend/   # REST API, Telegram validation, Firestore, and bot
```

## Running locally

The project uses Node.js and `pnpm`.

1. Install Node.js and `pnpm` from [the official guide](https://nodejs.org/en/download).

2. Start by installing dependencies for both parts of the app:

```bash
cd frontend && pnpm install
cd ../backend && pnpm install
```

3. The frontend needs the URL of the API. Create `frontend/.env` with:

```dotenv
VITE_BACKEND_URL=http://localhost:2222
```

4. The backend reads its configuration from `backend/.env`:

```dotenv
BOT_TOKEN=<bot_token>
PORT=2222
NODE_ENV=development
MASTER_TELEGRAM_IDS=<master_1_telegram_id>,<master_2_telegram_id>
DEV_TELEGRAM_USER_ID=<optional_master_telegram_id_for_local_testing>
FIREBASE_PROJECT_ID=<firebase_project_id>
FIREBASE_CLIENT_EMAIL=<service_account_client_email>
FIREBASE_PRIVATE_KEY=<service_account_private_key>
FRONTEND_URL=<optional_deployed_frontend_url>
CORS_ORIGINS=<optional_extra_origins_separated_by_commas>
BOOKING_REMINDERS_ENABLED=<optional_true_or_false>
```

`FRONTEND_URL` is the Mini App address opened by the bot's `/start` button and the main allowed CORS origin; it defaults to `https://test-mitin-massage-app.vercel.app`. With `NODE_ENV=development`, `http://localhost:5173` is allowed too. Put any other origin, for example a LAN address for testing on a phone, in `CORS_ORIGINS`.

5. If `FIREBASE_PRIVATE_KEY` is stored on one line in the `.env` file, keep line breaks as `\n`.
With those values in place, run the API in one terminal:

```bash
cd backend
pnpm dev
```

Then run the interface in another:

```bash
cd frontend
pnpm dev
```

Vite serves the app at `http://localhost:5173` by default, while the API listens on `http://localhost:2222`.

For development: uses the first ID in `MASTER_TELEGRAM_IDS` as the current user unless `DEV_TELEGRAM_USER_ID` is set to one of the configured master IDs. Change this value and restart the backend to emulate the other master locally.

For production: requests come from the Telegram Web App; the server checks the `x-telegram-init-data` header and validates that the signed data is still fresh.

The bot webhook is separate from Mini App authentication. In Render, set `TELEGRAM_WEBHOOK_SECRET` to a random value containing only letters, numbers, `_`, or `-`. Register the webhook by sending a `POST` request to `https://api.telegram.org/bot<BOT_TOKEN>/setWebhook` with `url=https://test-mitin-massage-app.onrender.com/webhook` and `secret_token` set to the same value. The backend checks Telegram's `X-Telegram-Bot-Api-Secret-Token` header before processing an update. Do not commit the secret or the bot token.

Firestore composite indexes are created from the links that Firestore prints in the error when a query needs a missing index.

## Booking reminders

Clients get a Telegram reminder with a cancel button 24 hours before their appointment. Bookings made less than 24 hours ahead don't get a separate reminder, because the confirmation was just sent.

The backend checks for due reminders itself every 5 minutes, with no external scheduler. Each booking is marked with `reminderSentAt` in the same transaction that claims it, so restarts or several instances never send a reminder twice. Reminders are on by default and off with `NODE_ENV=development`, so a local server doesn't message real clients; set `BOOKING_REMINDERS_ENABLED` to override.

This needs a server that doesn't sleep. On a free Render instance, which sleeps after about 15 minutes without requests, nothing is sent while it sleeps, and reminders that are still due go out after it wakes.

## API

Every route except `/`, `/health`, and `/webhook` expects Telegram authentication. The webhook instead requires the configured `X-Telegram-Bot-Api-Secret-Token` header. Routes below `/master` are restricted to the authenticated master's Telegram ID. Clients choose a master before viewing that master's calendar.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check that the server is available |
| `POST` | `/webhook` | Receive Telegram bot updates using the configured webhook secret |
| `GET` | `/role` | Read the current role and role-switching permission |
| `GET` | `/slots/masters` | List masters available for booking |
| `GET` | `/slots/availability/:masterId/:year/:month` | Get free slots for a master's month |
| `GET` | `/slots/:masterId/date/:date` | Get free slots for a master's date |
| `PUT` | `/slots/:id/book` | Book a slot |
| `PATCH` | `/slots/:id/cancel` | Cancel the current user's appointment |
| `DELETE` | `/master/slots/:id` | Delete a master's free slot or booked appointment |
| `POST` | `/master/slots` | Create slots for one or more dates for the authenticated master |
| `GET` | `/master/slots/:year/:month` | Get the authenticated master's slots for a month |
| `GET` | `/master/working-dates/:year/:month` | Get the authenticated master's working dates for a month |
| `GET` | `/master/booked-dates/:year/:month` | Get the authenticated master's booked dates for a month |
| `GET` | `/master/upcoming` | Get up to 10 upcoming booked slots for the authenticated master |

A slot-creation request looks like this:

Clients can cancel through `/slots/:id/cancel` in the Mini App or with the button in the bot's messages. Both refuse to cancel an appointment that has already started.

```json
{
  "dates": ["2026-09-10", "2026-09-11"],
  "time": {
    "start": "10:00",
    "end": "18:00"
  }
}
```

## Useful commands

| Directory | Command | What it does |
| --- | --- | --- |
| `frontend` | `pnpm dev` | Start the Vite development server |
| `frontend` | `pnpm build` | Check types and build the production app |
| `frontend` | `pnpm typecheck` | Run ESLint with automatic fixes |
| `backend` | `pnpm dev` | Start the API with file watching |
| `backend` | `pnpm build` | Compile TypeScript into `dist/` |
| `backend` | `pnpm start` | Run the compiled server |

## Continuous integration

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every pull request and on pushes to `main`: it installs dependencies with `pnpm install --frozen-lockfile`, builds the backend, and typechecks and builds the frontend.

## Deployment notes

The frontend is ready for Vercel: [frontend/vercel.json](frontend/vercel.json) sends SPA routes back to `index.html`. Before publishing, point `VITE_BACKEND_URL` at the public API and set `FRONTEND_URL` on the backend to the deployed frontend URL, along with the other production environment values. All bot texts are in [backend/src/telegram/texts.ts](backend/src/telegram/texts.ts).
