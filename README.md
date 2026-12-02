# mini-payment-system

A small payment system. Users have a balance, payments are safe to retry, and the balance can never go negative.

The project is built step by step through pull requests. This README grows with it, so each section says what works today.

## What you need

- Node.js 24 or newer (`.nvmrc` is provided, so `nvm use` picks the right one)
- npm 11 or newer, which comes with Node 24

No database to install. Data is stored in a local SQLite file using the SQLite module built into Node.

## Run it

```bash
git clone https://github.com/toriyama237/mini-payment-system.git
cd mini-payment-system
nvm use          # optional, only if you use nvm
npm install
npm run dev
```

Then open http://localhost:3000.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm test` | Run the automated tests |
| `npm run lint` | Check the code style |
| `npm run typecheck` | Check the TypeScript types |

## Status

| Part | State |
|---|---|
| Project setup | Done |
| Acceptance tests | Done, 38 passing |
| Payment service (accounts, payments, audit) | Done |
| HTTP API | Coming next |
| Audit endpoint | Planned |
| Web interface | Planned |

You can already run the whole behaviour of the system through the tests:

```bash
npm test
```

They cover the five scenarios of the exercise, including payments fired at the same time from several threads. How to try the payments by hand will be added here once the HTTP API exists.

## How we work

- `main` holds released versions only.
- `develop` is where work comes together. Every pull request targets it.
- Each change lives in a short branch named `type/short-description` and is merged with a squash.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).
- What the system must guarantee is listed in [docs/validation-criteria.md](docs/validation-criteria.md).

## License

[MIT](LICENSE)
