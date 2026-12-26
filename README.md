# Ariana Jewelers

Customer-facing responsive jewelry storefront, preserving the royal purple and gold theme. English, Pashto and Dari are supported, with right-to-left layouts, sample product browsing, product details, filtering, search, sorting, estimated gold pricing, cart persistence and WhatsApp order inquiries. No admin console or online payment is included.

## Stack and structure

- React 19 + TypeScript + Vite: `src/`, `index.html`
- Shared product model, sample catalog and price calculation: `shared/catalog.ts`
- Node.js + Express API + PostgreSQL (pg pool): `server/`
- PostgreSQL schema: `server/schema.sql`; idempotent sample seed: `server/seed.ts`

The ChatGPT Site deploys the static React build in `dist/`. It works immediately with the clearly marked sample catalog. The Node.js API and PostgreSQL require a separate runtime/database; no database credentials are configured or embedded in the published frontend. The storefront attempts to read `/api/catalog` and falls back to the sample catalog when an API is not present.

## Run locally, full stack

1. Install Node.js 22+ and PostgreSQL. Create an empty PostgreSQL database and a database user with schema creation/access privileges.
2. Run `npm ci`.
3. Set `DATABASE_URL` in the environment to your PostgreSQL connection string (see `.env.example`). For remote databases use the provider's TLS connection settings. Never place credentials in VITE_ variables or commit them.
4. Run `npm run db:seed`. Seeds six sample products and sample store settings without replacing existing rows, and migrates the retired WhatsApp number to +93 730 989 820. The order inquiry includes quantities, purity, weight, unit prices, line totals and the estimate rate in the selected language.
5. Run `npm run server` to start the API on port 3001.
6. In another terminal run `npm run dev`. Vite proxies `/api` to the local Node server.
7. Alternatively run `npm run build` and browse `http://localhost:3001`; the Node server serves the production frontend as well.

## API (read only)

- GET /api/catalog: current active products, sample gold rate and WhatsApp contact.
- GET /api/health: database availability.

To deploy separately, set FRONTEND_ORIGIN on the Node runtime to the expected origin, and set VITE_API_URL to the HTTPS API origin at frontend build time. The API never exposes credentials. Customer-specific estimates are stored only on their device and do not alter the database. Orders are submitted via WhatsApp, not recorded in the database. Business address, hours, stock, price and availability must be confirmed before commercial use.
