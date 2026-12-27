# Tomato Live

Food delivery with automatic rider dispatch, live tracking and signed payments.

- `backend/`: Node.js, Express, Prisma and PostgreSQL
- `frontend/`: React, Tailwind CSS and Zustand

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the parts work together.

## Run it

You need Node.js 24 and a PostgreSQL database.

1. Copy `backend/.env.example` to `backend/.env` and fill in your values.
2. Install and prepare the backend:

   ```
   cd backend
   npm install
   npm run db:emit
   npx prisma db init
   npm start
   ```

   `prisma db init` creates the tables in an empty database.
3. In a second terminal, start the frontend and open http://localhost:5173:

   ```
   cd frontend
   npm install
   npm run dev
   ```

The API documentation is at http://localhost:4000/docs, and the raw OpenAPI file is at `/docs.json`.

## Order flow

`PLACED → ACCEPTED → READY → PICKED_UP → DELIVERED`

- A `PLACED` order can be cancelled by its customer, its restaurant or an admin. Later orders cannot be cancelled.
- Cancelling a paid order does not send a refund, because the payment provider is a mock.
- A restaurant can accept an order only after the payment webhook marks it as paid.
- Each status change also checks the current status in the database, so two changes at once cannot both succeed.
- `POST /api/orders` needs an `Idempotency-Key` header. The same customer and key always return the same order.
- `total` and all prices are in paise.

## Dispatch

1. When an order becomes `READY`, the same transaction adds it to the `dispatch_jobs` queue table.
2. Four background workers read the queue. `FOR UPDATE SKIP LOCKED` gives each worker a different order.
3. A worker picks the nearest rider who is online, within 5 km and has a free place, then creates an offer.
4. The rider has 30 seconds to accept. After that, the offer expires and the order goes back to the queue. Riders who were already asked come last.
5. When no rider is free, the worker tries that order again after 3 seconds.

**How is double assignment prevented?** The database allows only one open or accepted offer for each order (a unique index), and accepting sets the rider only while the order has none. A rider's places are counted in `riders.open_orders`. The worker locks the rider's row before it adds one, and a database check stops the count from passing the capacity.

**What happens when a rider accepts after the timeout?** The accept needs `expires_at > now()` on the database clock, so it gets `409 OFFER_CLOSED`, even when the order has not moved to the next rider yet.

**How do location writes scale?** A location request does not touch the database. The server keeps the newest location of each rider in memory and saves all of them in one query every half second. One row per rider is overwritten, so the table does not grow. A GiST index on the map point keeps the nearest-rider search fast. A rider is offline when the last location is older than 60 seconds.

**Two orders on one route:** a rider who is already collecting from the same restaurant for a customer within 1 km is asked first.

## Live tracking

`GET /api/orders/:id/track` is a server-sent events stream. Send the token in the `Authorization` header. The first event is the current order, and a new one arrives after every status, payment or rider location change. Each event's data is the order JSON with `status`, `riderLocation` and `etaMinutes`. The ETA uses the straight-line distance at 20 km/h.

## Payments

`POST /api/payments/webhook` checks `X-Signature` against the raw body. Wrong signatures and signatures older than 5 minutes get `401`. Each event ID is processed once, and a repeat gets `200` with `"duplicate": true`.

`POST /api/orders/:id/pay` is the mock provider. It signs an event and sends it to the webhook.

## Test hooks

`POST /api/eval/actors` works only when `EVAL_MODE=true`. It creates ready-to-use accounts with tokens. Each test restaurant gets a small menu at `GET /api/restaurants/:id/menu`, and the riders start online 1 to 2 km from `near`.

## Commands

Run these in `backend/`:

| Command | What it does |
|---|---|
| `npm test` | Runs the integration tests on a temporary PostgreSQL server |
| `npm run simulate:load` | Sends 200 orders to 100 moving riders and checks for double assignment. Needs `EVAL_MODE=true`. Change it with `RIDERS`, `ORDERS` and `SECONDS` |
| `npm run simulate:rider` | Moves one rider for a demo. Set `RIDER_EMAIL` and `RIDER_PASSWORD` |
| `npm run create:admin` | Creates an admin. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` |
| `npm run create:samples` | Adds sample restaurants, menus and demo accounts. Set `DEMO_PASSWORD` |

## Deploy

The `Dockerfile` puts the frontend and backend in one container, so both use the same address. To try it with Docker, run this in the main folder and open http://localhost:4000:

```
docker build -t tomato-live .
docker run --rm --env-file backend/.env -e PORT=4000 -p 4000:4000 tomato-live
```

`render.yaml` describes the container for Render. Set `DATABASE_URI` there to the PostgreSQL connection string. The container does not create the tables, so run `npx prisma db init` once for a new database.

Run one instance. Live updates and waiting locations are kept in the memory of that process.
