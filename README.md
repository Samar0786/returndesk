# ReturnDesk

A full-stack returns and replacements support desk built with **Next.js (App Router)**, **Node.js / Express**, **PostgreSQL**, and **Tailwind CSS**.

* **Live Application:** `https://returndesk-iid6e5a15-mohd-samars-projects.vercel.app/`
* **Live API Health Check:** `https://returndesk-d53n.onrender.com/health`
* **Repository:** `https://github.com/Samar0786/returndesk`

> **Note on hosted API cold start:** The backend runs on Render's free tier, which sleeps after 15 minutes of inactivity. The first request after idle time may take ~30–45 seconds to wake up (the UI shows a wake-up notice automatically); subsequent requests are fast.

---

## Features Implemented

* **Raise Return Requests:** Automatically generates sequential references (`RET-1001`, `RET-1002`, ...) using a PostgreSQL `SEQUENCE`.
* **Server-Side Queue Controls:** Combined search (reference, order number, customer name/email, item name), status filter, reason filter, sorting, and pagination run directly in PostgreSQL.
* **URL-Synced Desk State:** Search, filters, sort order, and pagination stay synced with URL query parameters so page refreshes and shared links keep the same view.
* **Business Rules Enforced on Server + Database:**
  1. **Strict Status Flow:** `Open → In Review → Approved | Rejected`, and `Approved → Completed`. `Rejected` and `Completed` are final.
  2. **Approval Resolution Rules:** Approving requires `Refund` (with `refund_amount > 0`), `Replacement` (no refund amount), or `Store Credit` (no refund amount).
  3. **One Live Request per Order + Item:** Case- and whitespace-normalized checks block duplicate live requests (`Open`, `In Review`, `Approved`), while allowing a new one after the previous request is `Rejected` or `Completed`.
  4. **Locked Once Decided:** Customer and item details cannot be edited once `Approved`, `Rejected`, or `Completed`; internal notes can still be added at any time.
  5. **Soft Removal:** Removing a request sets `deleted_at` (keeping the row and notes in PostgreSQL), hides it from list/detail endpoints, and is allowed only for `Open` or `Rejected` requests.
* **Append-Only Chronological Notes:** Immutable case notes allowed at every stage of a request's lifecycle.
* **Responsive Interface:** Desktop table and mobile card layout usable down to `375px`, with `350ms` debounced search, loading skeletons, empty states, and inline server error alerts.
* **Automated Business-Rule Tests:** `npm test` runs 6 integration tests (`node:test`) covering all 5 business rules, SQL search/filter/sort/paging, soft-delete DB persistence, and JSON error contracts.

---

## Project Structure

```text
returndesk/
├── docker-compose.yml            # Local PostgreSQL 16 container
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                # Express app setup, CORS, Helmet, routes, error middleware
│   │   ├── server.js             # HTTP entry point
│   │   ├── constants/            # Statuses, reasons, resolutions, transition state machine
│   │   ├── db/
│   │   │   ├── pool.js           # pg connection pool (local & SSL-hosted Postgres)
│   │   │   ├── migrate.js        # Transactional, idempotent SQL migration runner
│   │   │   ├── seed.js           # Idempotent seed script (35 requests + 32 notes)
│   │   │   └── migrations/       # Raw SQL schema with CHECK constraints & partial indexes
│   │   ├── errors/               # AppError class
│   │   ├── middleware/           # Zod request validation & global JSON error handler
│   │   ├── validators/           # Zod schemas for params, query, and bodies
│   │   ├── repositories/         # Parameterized PostgreSQL queries
│   │   ├── services/             # Business rule enforcement & response shaping
│   │   ├── controllers/          # Thin HTTP adapters
│   │   └── routes/               # /api/v1/returns route definitions
│   └── tests/
│       └── businessRules.test.js # Automated API & business-rule tests (node:test)
└── frontend/
    ├── .env.example
    └── src/
        ├── app/                  # Next.js App Router pages (/, /returns/[id])
        ├── components/           # ReturnsDesk, DeskShell, RequestDetail, Modals, StatusBadge, Navbar
        └── lib/                  # Centralized API client & shared display constants
```

---

## Local Setup (From a Clean Machine)

### Prerequisites
* Node.js 20+ and npm
* Docker Desktop (or any local PostgreSQL 16 instance)

### 1. Clone and start PostgreSQL
```bash
git clone [https://github.com/Samar0786/returndesk.git](https://github.com/Samar0786/returndesk.git)
cd returndesk
docker compose up -d
```

### 2. Configure & run the Backend
```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
The API runs at `http://localhost:4000` (health check: `GET http://localhost:4000/health`).

> **Re-seeding cleanly:** `npm run db:seed` skips if rows already exist. To wipe and restore the exact 35 seeded requests starting at `RET-1001`, run `npm run db:reset`.

### 3. Run the automated business-rule tests
```bash
cd backend
npm test
```

### 4. Configure & run the Frontend
In a separate terminal from the project root:
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## API Overview

Base path: `/api/v1/returns`

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/returns` | List active requests with `q`, `status`, `reason`, `sortBy`, `sortOrder`, `page`, `limit` + status summary counts |
| `POST` | `/api/v1/returns` | Create a new return request (`201 Created`; `409` on duplicate live order+item) |
| `GET` | `/api/v1/returns/:id` | Fetch single active request with chronological `notes` and `allowed_actions` (`404` if missing or removed) |
| `PATCH` | `/api/v1/returns/:id` | Edit customer/order/item details (`409 REQUEST_LOCKED` once decided) |
| `PATCH` | `/api/v1/returns/:id/status` | Transition status & record approval resolution/refund (`409` illegal transition; `422` resolution/refund mismatch) |
| `DELETE` | `/api/v1/returns/:id` | Soft-delete request (`Open` or `Rejected` only; `409` otherwise) |
| `POST` | `/api/v1/returns/:id/notes` | Append an immutable note at any lifecycle stage (`201 Created`) |

### Error Response Contract
Every expected failure returns a consistent JSON error and HTTP status (`400` validation/JSON, `404` missing/removed, `409` state/conflict rule, `422` resolution/refund rule):

```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Cannot transition from \"Open\" to \"Completed\". Legal next status(es): In Review.",
    "details": {
      "current_status": "Open",
      "attempted_status": "Completed",
      "allowed_next_statuses": ["In Review"]
    }
  }
}
```

---

## Key Design Decisions & Trade-Offs

1. **Separate Express Backend + Next.js Frontend:** Keeps API routes, middleware, and automated tests cleanly separated from the UI. Trade-off: requires CORS setup and hosting the API separately on Render instead of a single deployment.
2. **Raw Parameterized SQL (`pg`) over an ORM:** Gives direct control over combined SQL filtering, sorting, pagination, PostgreSQL `CHECK` constraints, `SEQUENCE` reference numbers, and partial unique indexes without ORM overhead. Sort columns use a strict whitelist to prevent SQL injection.
3. **Defense-in-Depth Rule Enforcement:** All 5 rules are checked in `returnService.js` (for clear error messages) **and** backed by PostgreSQL constraints (`chk_resolution_by_status`, `chk_refund_amount_by_resolution`, `chk_soft_delete_allowed_status`, and the partial unique index `uq_live_request_per_order_item`) so concurrent requests cannot break data integrity.
4. **Dedicated `PATCH /:id/status` Endpoint:** Keeping status transitions separate from detail edits (`PATCH /:id`) avoids mixing conflicting rules (details lock once decided, while transitions validate resolutions and refund amounts).
5. **Server-Computed `allowed_actions`:** Every response returns `allowed_actions` (`next_statuses`, `can_edit`, `can_remove`, `can_add_note`) from `constants/returnDesk.js`. The UI shows only legal buttons without duplicating business rules, while the server still enforces everything independently.
6. **JavaScript + Zod:** Enables fast, reliable delivery within 24 hours while enforcing strict runtime validation at every API boundary (`.strict()` rejects unknown fields).

---

## Assumptions & Scope Notes

* **No authentication / multi-user accounts:** Models an internal support desk; notes take an optional `author_name` (defaulting to `Support Agent`).
* **Item uniqueness key:** Rule #3 checks `LOWER(TRIM(order_number))` + `LOWER(TRIM(item_name))` across live active requests (`status NOT IN ('Rejected', 'Completed') AND deleted_at IS NULL`). With a product catalog, `item_sku` would replace `item_name`.
* **Currency:** Refund amounts are stored as `NUMERIC(10, 2)` and formatted in INR (`₹`).
* **What I would add next:** Agent login with RBAC, an automatic status-change audit log alongside manual notes, and CSV export of filtered queue results.

---

## Time Spent

Approximately `16` hours across schema design, backend API & automated business-rule testing, responsive frontend build, and deployment.