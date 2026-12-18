# System design

## Architecture
```mermaid
flowchart LR
  B[Browser: React app] -->|/api over HTTPS| F[Vercel frontend project]
  F -->|forwards /api| A[Vercel backend: Express API]
  A --> M[(MongoDB Atlas)]
```
- **Frontend** (`frontend/`): React single-page app built by Vite. Screens are loaded on demand.
- **Backend** (`backend/`): Express REST API. Routes are grouped by resource; one middleware checks the token and role, another runs every write in a database transaction together with its activity-log entry.
- **Database:** MongoDB. `src/db/mongo.js` is the real driver, `src/db/memory.js` is an in-memory stand-in with the same interface for local demos and quick tests.
- **Authentication:** `POST /api/auth/login` checks a bcrypt hash and returns a signed JWT (12 hours). Every other route needs `Authorization: Bearer <token>`. The user is looked up again on each request (cached for 10 seconds), so a disabled account loses access almost immediately.

## Roles
| Role | Can do |
|---|---|
| ADMIN | Everything, plus users, activity log, demo reset |
| MANAGER | Livestock, slaughter, stock adjustments, suppliers, customers, sales, expenses, reports |
| STAFF (cashier) | Sales, customers, payments, stock levels. Costs and profit are removed from every response. |

## Data model
```mermaid
erDiagram
  USERS { text _id "username" text name text hash text role bool active }
  SUPPLIERS { text _id text name text phone text address }
  LIVESTOCK { text _id text type text breed real wt text supplier real price text status }
  SLAUGHTER { text _id text aid FK real meat real bones real fat real waste }
  INVENTORY { text _id "product" real kg real min real cost }
  CUSTOMERS { text _id text name text phone text type }
  SALES { text _id "INV-1001" text cid FK real disc real paid array items }
  PAYMENTS { text cid FK real amt text date }
  EXPENSES { text _id text cat real amt text date }
  AUDIT { text at text user text action }
  SUPPLIERS ||--o{ LIVESTOCK : supplies
  LIVESTOCK ||--o| SLAUGHTER : becomes
  SLAUGHTER }o--|| INVENTORY : adds_to
  CUSTOMERS ||--o{ SALES : buys
  CUSTOMERS ||--o{ PAYMENTS : pays
  INVENTORY ||--o{ SALES : sold_in_items
```
Sale items are stored inside the sale as `{ inv, kg, price, cost }`, where `cost` is the stock cost per kg at the moment of sale. Other collections: `counters` (id numbers), `meta` (first-run flag).

## Business rules (enforced on the server, inside transactions)
- Animal status goes Received → Approved or Rejected → Slaughtered. A slaughtered animal cannot be edited, deleted or slaughtered again.
- Slaughter output (meat + bones + fat + waste) cannot exceed live weight. Meat, bones and fat are added to stock.
- Stock cost per kg is a weighted average: `(old kg × old cost + animal price) / (old kg + new meat kg)`. The animal's price enters costs through stock, so it is not also counted as an expense.
- A sale cannot take more than is in stock, even across several lines of the same product. Discount cannot exceed the bill and paid cannot exceed the total.
- A payment clears the oldest unpaid invoices first and cannot exceed the balance.
- Profit = revenue (after discount) − cost of meat sold − expenses.
- The last active administrator cannot be deleted, disabled or demoted; you cannot delete your own account.

## API
All paths start with `/api`. `R` = needs sign-in; roles in brackets.

| Method and path | Roles |
|---|---|
| `GET /health` | public |
| `POST /auth/login` | public |
| `GET /auth/me`, `POST /auth/password` | all |
| `GET/POST /users`, `PUT/DELETE /users/:id`, `POST /users/:id/password` | admin |
| `GET/POST /livestock`, `PUT/DELETE /livestock/:id`, `POST /livestock/:id/status` | admin, manager |
| `GET/POST /suppliers`, `PUT/DELETE /suppliers/:id` | admin, manager |
| `GET/POST /slaughter` | admin, manager |
| `GET /inventory` | all (cost hidden from cashier) |
| `POST /inventory/:id/adjust` | admin, manager |
| `GET /customers`, `GET /customers/:id`, `POST /customers`, `POST /customers/:id/payment` | all |
| `PUT/DELETE /customers/:id` | admin, manager |
| `GET /sales`, `GET /sales/:id`, `POST /sales` | all (cost and profit hidden from cashier) |
| `GET/POST /expenses`, `PUT/DELETE /expenses/:id` | admin, manager |
| `GET /dashboard` | all (reduced for cashier) |
| `GET /reports/summary?from&to` | admin, manager |
| `GET /audit` | admin |
| `POST /reset` | admin (off on the live site) |

Errors are JSON `{ "error": "message" }` with the right status (400 invalid input, 401 not signed in, 403 role not allowed, 404, 409 conflict with a rule).
