# System design
## Architecture
Two separate parts, deployed separately:
- **Frontend** (`frontend/`): React (Vite) single-page app. Hosted on Vercel.
- **Backend** (`backend/`): Node.js + Express REST API. Hosted on Vercel as a serverless function.
- **Database:** MongoDB (Atlas).

The browser calls the API with `fetch`; the backend only accepts calls from the frontend address set in `FRONTEND_ORIGIN` (CORS).
Auth: `POST /api/login` checks a bcrypt-hashed password and returns a signed JWT (12 h). The token is sent in the `Authorization` header. Every other route checks the token and the role.

## Roles
| Role | Can do |
|---|---|
| ADMIN (only one) | Everything, plus creating Manager and Staff users and resetting their passwords |
| MANAGER | Livestock, slaughter, inventory, expenses, customers, sales |
| STAFF | Sales, customers, payments |

## Data model (MongoDB; sale items are stored inside each sale)
```mermaid
erDiagram
  CUSTOMERS ||--o{ SALES : buys
  SALES ||--|{ SALE_ITEMS : contains
  INVENTORY ||--o{ SALE_ITEMS : sold_as
  LIVESTOCK ||--o| SLAUGHTER : becomes
  CUSTOMERS ||--o{ PAYMENTS : pays
  USERS { int id PK  text username  text hash  text role }
  LIVESTOCK { text id PK  text type  real wt  real price  text status }
  SLAUGHTER { text id PK  text aid FK  real meat  real bones  real fat  real waste }
  INVENTORY { text id PK  real kg  real min_kg  real cost }
  SALES { text id PK  text cid FK  real disc  real paid }
  SALE_ITEMS { int id PK  text sale_id FK  text inv FK  real kg  real price  real cost }
```
Other collections: `expenses`, `audit`, `counters`, `meta`.

## Business rules (enforced in the server, inside transactions)
- A slaughter adds meat, bones and fat to stock and marks the animal Slaughtered. An animal cannot be slaughtered twice, and output cannot exceed live weight.
- A sale cannot exceed stock; it reduces stock and stores the cost per kg at sale time.
- Stock cost uses weighted average cost. Livestock cost enters stock through slaughter, so it is not counted again as an expense.
- Profit = revenue (after discount) − cost of goods sold − operating expenses.

## API
| Method and path | Roles |
|---|---|
| POST /api/login | public |
| GET /api/state | all |
| POST/PUT/DELETE /api/livestock[/:id], POST /api/livestock/:id/status | admin, manager |
| POST /api/slaughter | admin, manager |
| POST /api/inventory/:id/adjust | admin, manager |
| POST /api/sales | all |
| POST /api/customers, POST /api/customers/:id/payment | all |
| DELETE /api/customers/:id | admin, manager |
| POST/PUT/DELETE /api/expenses[/:id] | admin, manager |
| POST /api/reset, GET /api/audit, GET/POST/DELETE /api/users[/:id] | admin |
| POST/DELETE /api/suppliers[/:id] | admin, manager |
| POST /api/password | all |
