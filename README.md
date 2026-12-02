# mini-payment-system

[![CI](https://github.com/toriyama237/mini-payment-system/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/toriyama237/mini-payment-system/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/toriyama237/mini-payment-system)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A5%2024-339933?logo=node.js&logoColor=white)](.nvmrc)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/en/v1.0.0/)

A small payment system. Users have a balance, payments are safe to retry, and the balance can never go negative.

The project is built step by step through pull requests. This README grows with it, so each section says what works today.

## Preview

<p align="center">
  <img src="docs/screenshots/desktop.png" alt="Account page in light mode" width="48%">
  <img src="docs/screenshots/dark.png" alt="Account page in dark mode" width="48%">
</p>
<p align="center">
  <img src="docs/screenshots/history.png" alt="History with search, pagination and details" width="48%">
  <img src="docs/screenshots/mobile.png" alt="Account page on a phone" width="22%">
</p>

## Two ways to run it

| You have | Go to |
|---|---|
| Docker | [Run it with Docker](#run-it-with-docker), nothing else to install |
| Node.js 24 or newer | [Run it with Node](#run-it-with-node) |

### Run it with Docker

```bash
git clone https://github.com/toriyama237/mini-payment-system.git
cd mini-payment-system
docker compose up --build
```

Then open http://localhost:3000. Data is kept in a Docker volume, so it survives a restart. Run `docker compose down -v` to wipe it.

Without Compose:

```bash
docker build -t mini-payment-system .
docker run -p 3000:3000 -v payments-data:/data mini-payment-system
```

### Run it with Node

You need Node.js 24 or newer (`.nvmrc` is provided, so `nvm use` picks the right one) and npm 11 or newer, which comes with Node 24. There is no database to install: data lives in a local SQLite file, using the SQLite module built into Node.

```bash
git clone https://github.com/toriyama237/mini-payment-system.git
cd mini-payment-system
nvm use          # optional, only if you use nvm
npm install
npm run dev
```

Then open http://localhost:3000. You can create an account, make payments and see the history right from the page. The small badge at the top re-checks the whole ledger after every payment.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm test` | Run the automated tests |
| `npm run lint` | Check the code style |
| `npm run typecheck` | Check the TypeScript types |

The same four checks (lint, typecheck, tests, build) run on every pull request through GitHub Actions.

## Status

| Part | State |
|---|---|
| Project setup | Done |
| Automated tests | Done, 106 passing |
| Payment service (accounts, payments, audit) | Done |
| Continuous integration | Done |
| HTTP API | Done |
| Web interface (account, payments, history, animations) | Done |
| Scenario demo page | Done |
| English and French interface | Done |
| PDF account statement and receipts | Done |
| Dark mode, search, pagination, offline banner | Done |
| Docker image | Done |

## What the interface does for you

- **Hide your balance.** The eye icon next to the balance masks it. The choice is remembered, and the amount never flashes on screen while the page loads.
- **A refusal explains itself.** If a payment is refused, you see what you asked for, what you have, how much is missing, and a button to pay what you can afford.
- **Tap a payment for the details.** What happened in plain words, the effect on your balance, the exact date, and a reference you can copy in one click.
- **Two languages.** The globe button switches between English and French. The choice is remembered, and the PDF follows it.
- **PDF statement.** One click exports the payments you are looking at (all, paid or not paid) with the holder, the balance, the totals and every reference.
- **A premium balance card** with gradients, a gliding shine and a count up.
- **Confirmation for big payments.** Anything large, or most of your balance, shows what your balance will become and waits for a click.
- **Receipts.** Each paid payment has a one page PDF receipt in its details.
- **Search and pages.** Find a payment by reference or amount, and browse ten at a time.
- **Dark mode.** The moon button switches it. It follows your system the first time and remembers your choice.
- **Offline banner.** If the connection drops, a banner appears and the Pay button waits instead of failing.
- **Filters.** All, Paid or Not paid, with counts.
- **Quick amounts** and live thousands separators while you type.
- **Safe retries.** If the connection drops, pressing Pay again cannot charge you twice.
- **Motion with a purpose.** The balance counts up, the money leaving flies away, a check mark draws itself, a refused form shakes. Everything calms down if your system asks for reduced motion.

## Watch the scenarios run

Open http://localhost:3000/demo (or click "Scenarios" in the header) and press **Run all**. The page plays the five scenarios of the exercise live, plus a stress test with 200 payments at once, and checks the ledger after each one.

<p align="center">
  <img src="docs/screenshots/scenarios.png" alt="The scenarios page with every scenario passed" width="60%">
</p>

Scenario E crashes a payment on purpose, right after the debit, to show that nothing is left half done. That switch only exists in development: `npm run dev` turns it on through `.env.development`, and `npm start` leaves it off, so the page then marks scenario E as skipped.

## Try it by hand

Start the app with `npm run dev`, then use a second terminal. Amounts are whole numbers of FCFA.

```bash
# 1. Create a user with 100 000 FCFA
curl -s -X POST localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Awa","balance":100000}'
# {"id":1,"name":"Awa","balance":100000,...}

# 2. Pay 30 000 FCFA (the Idempotency-Key header is required)
curl -s -X POST localhost:3000/api/payments \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-1' \
  -d '{"userId":1,"amount":30000}'

# 3. Send the exact same request again: same answer, no second debit
curl -s -X POST localhost:3000/api/payments \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-1' \
  -d '{"userId":1,"amount":30000}'

# 4. Check the balance, which is now 70 000
curl -s localhost:3000/api/users/1/balance
```

Data is stored in `data/payments.db`. Set `DATABASE_PATH` to use another file, or delete the `data` folder to start fresh.

### API

| Method and path | What it does | Answers |
|---|---|---|
| `POST /api/users` | Create a user with a balance | `201`, `400` |
| `GET /api/users/:id` | Read a user | `200`, `404` |
| `GET /api/users/:id/balance` | Read the available balance | `200`, `404` |
| `POST /api/payments` | Make a payment (needs `Idempotency-Key`) | `201` paid, `422` insufficient funds, `400`, `404`, `409` |
| `GET /api/payments/:reference` | Read one payment | `200`, `404` |
| `GET /api/users/:id/payments` | Payment history, newest first | `200`, `404` |
| `GET /api/audit` | Check every balance against the ledger | `200` |

Errors always look like `{"error": "CODE", "message": "..."}`. A `409` means the same `Idempotency-Key` was already used for a different request.

### Run the tests

```bash
npm test
```

They cover the five scenarios of the exercise, the HTTP API, and payments fired at the same time from several threads.

## How we work

- `main` holds released versions only.
- `develop` is where work comes together. Every pull request targets it.
- Each change lives in a short branch named `type/short-description` and is merged with a squash.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).
- How it works and why: [docs/architecture.md](docs/architecture.md).
- What the system must guarantee is listed in [docs/validation-criteria.md](docs/validation-criteria.md).

## License

[MIT](LICENSE)
