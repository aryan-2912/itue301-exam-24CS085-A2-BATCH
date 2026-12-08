# SwiftParcel — Courier Booking & Tracking System (ITUE301 Set A)

A full-stack courier booking, tracking, and hub operations platform built with the MERN stack, JWT authentication, `node-cache` response caching, and `EventEmitter`-based asynchronous notifications.

## Technology Stack

- **Frontend**: React 18, Vite 5, React Router v6, Fetch API
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose
- **Authentication**: `bcrypt` + `jsonwebtoken` (1-hour Bearer JWT)
- **Caching**: `node-cache` (60s TTL on `GET /api/v1/hubs`)
- **Background Processing**: Node.js `EventEmitter`

## Project Structure

```text
AWDF_EXTERNAL/
├── backend/
│   ├── config/          # DB connection, node-cache instance, hub seeding
│   ├── controllers/     # Auth, Hub, and Parcel route handlers
│   ├── events/          # Shared ParcelEventEmitter instance
│   ├── listeners/       # Async notification listener (2s simulated SMS/email)
│   ├── middleware/      # requestLogger, authGuard, authorize, validateParcel, errorHandler
│   ├── models/          # Customer, Hub, Parcel Mongoose schemas
│   ├── routes/          # Express routers for /auth, /hubs, /parcels
│   ├── .env             # Local environment variables (gitignored)
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # NavBar, ParcelCard, ProtectedRoute
│   │   ├── context/     # AuthContext (customer, token, role, login/logout)
│   │   ├── pages/       # LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env             # VITE_API_URL (gitignored)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

## Setup & Run Instructions

### 1. Local MongoDB Setup

Ensure your local MongoDB Windows service is running on `mongodb://127.0.0.1:27017`. On first startup, the backend automatically connects to `swiftparcel` and seeds three default hubs (two operational, one non-operational).

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` (see `.env.example`):

```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_secret_key
PORT=5000
```

Start the backend:

```bash
npm start
# or: node server.js
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend dev server or build for production:

```bash
npm run dev
npm run build
```

## API Endpoint Summary

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register customer (role forced to `customer`) | `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1h JWT | `200`, `400`, `401` |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, `X-Cache`) | `200` |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate cache | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/v1/parcels` | Customer | Book parcel, compute server charge, emit event | `201`, `400`, `401`, `403` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels (newest first) | `200`, `401`, `403` |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for agent operations | `200`, `401`, `403` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel a `booked` parcel | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status (`booked` → `in-transit` → `out-for-delivery` → `delivered`) | `200`, `400`, `401`, `403`, `404` |

## Richardson Maturity Model Level

**Level 2 (HTTP Verbs & Status Codes):** SwiftParcel exposes resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) for distinct operations. It also returns semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

## Production Bundle-Size Comparison (Lazy Loading)

Using `React.lazy()` and `<Suspense>` for `AgentPanel` splits the agent-only operations UI into a separate production chunk (`vite build` output):

| Chunk | Size (Raw) | Size (Gzip) | Purpose |
| :--- | :--- | :--- | :--- |
| `dist/assets/index-DeHRGBwR.js` | `179.40 kB` | `57.98 kB` | Core app, routing, customer pages |
| `dist/assets/AgentPanel-DBfRx_GT.js` | `4.22 kB` | `1.45 kB` | Lazy-loaded `AgentPanel` chunk |
| `dist/assets/index-BhzpOtei.css` | `4.49 kB` | `1.49 kB` | Application stylesheet |

Customer users never download `AgentPanel-DBfRx_GT.js` on initial page load; the chunk is fetched only when an authenticated agent navigates to `/agent`.

## Cache Performance Measurements (`GET /api/v1/hubs`)

Measured against the local Express + MongoDB server (3 cache misses after cold start / `PATCH` invalidation, and 3 subsequent cache hits):

| Trial | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| 1 | `6.79 ms` | `1.02 ms` |
| 2 | `1.67 ms` | `0.57 ms` |
| 3 | `1.93 ms` | `0.62 ms` |
| **Average** | **`3.46 ms`** | **`0.74 ms`** |

**Interpretation:** Serving `hubs:all` from `node-cache` in memory avoids the MongoDB query and Mongoose hydration overhead, reducing average response time by ~4.7x (`3.46 ms` → `0.74 ms`).

## Scaling Analysis (Multi-Instance Deployment)

Running local `node-cache` and an in-process `EventEmitter` fails when three backend instances sit behind a load balancer because each instance maintains isolated memory: a cache invalidation on Instance A leaves stale hub data in Instances B and C, and an emitted event only executes within the originating process (risking lost notifications on restart). Replacing `node-cache` with a shared **Redis** cache ensures all stateless instances read and invalidate a single source of truth. Similarly, publishing booking events to a distributed message broker such as **RabbitMQ** or **Kafka** guarantees durable, cross-instance asynchronous processing with independent worker scaling.

## Testing Instructions

1. Start MongoDB (`127.0.0.1:27017`), `backend` (`npm start`), and `frontend` (`npm run dev`).
2. **Customer Flow**: Register at `/`, sign in, book a parcel at `/book` (observe live charge calculation and `trackingId`), view and filter parcels at `/my-parcels`, and cancel a `booked` parcel.
3. **Agent Flow**: Promote a registered user's `role` to `'agent'` in MongoDB (`swiftparcel.customers`), sign in, open `/agent` (observe lazy chunk load in Chrome DevTools Network tab under Slow 3G), toggle hub availability, and advance parcel statuses.
4. **Caching & Events**: Call `GET /api/v1/hubs` twice to observe `X-Cache: MISS` then `X-Cache: HIT`. Book a parcel via `POST /api/v1/parcels` and check the backend terminal to confirm `[POST] [/api/v1/parcels] [201]` logs before `[NOTIFY] done`.
