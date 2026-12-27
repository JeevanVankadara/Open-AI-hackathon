# Tomato Live architecture

Tomato Live is a food delivery app. Customers order, restaurants cook, and the server finds a nearby rider for each order. This file explains how the parts fit together. See [README.md](README.md) for setup and commands.

## Overview

One container runs one Node.js process. It serves the React app, the API, the live updates and the background workers.

```mermaid
flowchart LR
  subgraph Browsers
    C[Customer]
    K[Restaurant]
    R[Rider]
  end
  subgraph Container["Container on Render"]
    F[Built React files]
    A[Express API]
    M[(Memory: live connections<br/>and waiting locations)]
    W[Background workers]
  end
  D[(PostgreSQL)]
  C & K & R -->|pages| F
  C & K & R -->|JSON requests| A
  A -->|server-sent events| C & K & R
  A <--> M
  W <--> M
  A <--> D
  W <--> D
```

| Part | Technology |
|---|---|
| Frontend | React, React Router, Zustand, Tailwind CSS, Leaflet, Vite |
| Backend | Node.js 24, Express |
| Database | PostgreSQL through Prisma, with raw SQL for the dispatch queue |
| Login | JWT and bcrypt |
| Maps and address search | OpenStreetMap, called directly from the browser |
| Hosting | Docker on Render |

## Backend

A request passes through these layers:

```text
routes → middleware and validation → controllers → services → models → PostgreSQL
```

| Folder in `backend/` | Purpose |
|---|---|
| `routes/` | Lists the endpoints and the checks for each one |
| `middleware/` | Login, roles, rate limits, webhook signatures and errors |
| `validation/` | Checks the input of each request |
| `controllers/` | Handles the request and sends the response |
| `services/` | Dispatch loops, location saving, live updates and the mock payment provider |
| `models/` | Database queries and the Prisma schema |
| `utils/` | Small shared helpers |
| `simulator/`, `scripts/` | Demo riders, load test, admin account and sample data |
| `tests/` | Integration tests that use a temporary PostgreSQL server |

Controllers call models directly when no shared logic is needed.

`server.js` connects to the database, starts the background loops and then listens for requests. Addresses under `/api` go to the API. Other page addresses get `index.html`, so React can show the page.

## Frontend

| Folder in `frontend/src/` | Purpose |
|---|---|
| `pages/` | One file for each page |
| `components/` | Shared parts of the pages |
| `hooks/` | Live orders, rider location and offers |
| `services/` | API requests |
| `stores/` | Shared state. Login, cart and address are also kept in the browser |

Each role has its own pages, and `RoleRoute` controls who can open them. The API checks the role again on each protected request.

## Data

```mermaid
erDiagram
  USERS ||--o| RESTAURANTS : owns
  USERS ||--o| RIDERS : "is a"
  USERS ||--o{ ORDERS : places
  RESTAURANTS ||--o{ MENU_ITEMS : offers
  RESTAURANTS ||--o{ ORDERS : receives
  ORDERS ||--o{ ORDER_ITEMS : contains
  MENU_ITEMS ||--o{ ORDER_ITEMS : "ordered as"
  RIDERS ||--o{ ORDERS : delivers
  RIDERS ||--o| RIDER_LOCATIONS : "is at"
  ORDERS ||--o| DISPATCH_JOBS : "waits in"
  ORDERS ||--o{ OFFERS : "is offered through"
  RIDERS ||--o{ OFFERS : gets
  ORDERS ||--o{ PAYMENT_EVENTS : "is paid by"
```

- Prices are in paise. An order item copies the dish name and price, so later menu changes do not affect old orders.
- `dispatch_jobs` holds only the orders that are waiting for a rider.
- `rider_locations` holds one row for each rider, not a history.

## Order flow

```mermaid
stateDiagram-v2
  [*] --> PLACED: customer orders
  PLACED --> ACCEPTED: restaurant accepts a paid order
  PLACED --> CANCELLED: customer, restaurant or admin
  ACCEPTED --> READY: restaurant finishes cooking
  READY --> PICKED_UP: assigned rider
  PICKED_UP --> DELIVERED: assigned rider
```

- Each update also checks the current status in the database, so two changes at once cannot both succeed.
- A unique index on the customer and `Idempotency-Key` stops a repeated request from creating a second order.

## Dispatch

```mermaid
sequenceDiagram
  participant K as Restaurant
  participant A as API
  participant D as PostgreSQL
  participant W as Worker
  participant R as Rider
  K->>A: Mark order READY
  A->>D: Save status and add dispatch job
  W->>D: Lock the next job
  W->>D: Reserve a rider and create a 30-second offer
  R->>A: Ask for offers every 3 seconds
  A-->>R: Offer
  alt Rider accepts in time
    R->>A: Accept
    A->>D: Close the offer and assign the order
  else Rider declines or time runs out
    A->>D: Free the rider's place and add the job again
  end
```

Four workers run at the same time, and another loop expires old offers.

A rider can get an offer when they are within 5 km, sent a location in the last 60 seconds and have a free place. Workers then choose in this order:

1. Riders who have had the fewest offers for this order. Riders who declined it are left out.
2. Riders already collecting from the same restaurant for a customer within 1 km.
3. The nearest rider.

If nobody fits, the worker tries that order again after 3 seconds.

These rules stop two riders from getting the same order:

- `FOR UPDATE SKIP LOCKED` gives each worker a different job.
- A unique index allows only one pending or accepted offer for each order.
- Accepting assigns the rider only while the order has none.
- A row lock and a database check keep each rider within their capacity.

## Live tracking

1. The rider's browser sends its location every 5 seconds.
2. The server keeps only the newest location of each rider in memory.
3. Every half second, one query saves all waiting locations.
4. The server sends the changed orders to the people following them.

Live updates use server-sent events, because they only go from the server to the browser. Rider actions and locations are normal requests. The app follows `/api/orders/stream`, which covers all of a user's orders and reconnects after 3 seconds if it drops. `/api/orders/:id/track` follows one order.

## Payments

`POST /api/orders/:id/pay` acts as the payment provider. It signs an event and sends it to `/api/payments/webhook`, as a real provider would. The webhook:

1. Checks the HMAC-SHA256 signature against the raw body, and refuses signatures older than 5 minutes.
2. Checks that the amount matches the order total.
3. Saves the event ID and marks the order as paid in one transaction. A repeated event changes nothing.

## Security

- Passwords are hashed with bcrypt. Login tokens last one hour.
- Users see only their own orders. Admins see all of them.
- Riders can act only for their own account.
- Login and signup allow 30 requests a minute for each IP address. Placing orders allows 300 a minute for each customer.
- Location requests trust the signed token without a database query, because they arrive so often. Other protected requests also check that the account still exists.
- `EVAL_MODE=true` lets anyone create test accounts. Turn it off after judging.

## Limits and next steps

| Current limit | Reason | Next step |
|---|---|---|
| Only one instance can run | Live connections and waiting locations are in its memory | Share them through Redis or PostgreSQL `LISTEN/NOTIFY` |
| A restart can lose up to about half a second of locations | They are saved in batches | The next location replaces them, so no change is needed |
| Dispatch stops while a free Render instance sleeps | The workers run in the same process | Use an instance that stays on. Waiting orders are safe in the database |
| ETA uses a straight line at 20 km/h | It needs no outside service | Use a routing service |
| Cancelling a paid order does not refund it | The payment provider is a mock | Add refunds with a real provider |
