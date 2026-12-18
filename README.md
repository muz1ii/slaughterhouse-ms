# Slaughterhouse Management System

A web system for a slaughterhouse and meat shop. It follows an animal from the gate to the invoice: livestock intake and approval, slaughter yield, meat stock with cost per kg, sales with credit and payments, expenses, and a profit and loss report.

- **Frontend:** React 18 + Vite (code-split, installable on phones, light and dark theme)
- **Backend:** Node.js + Express REST API, JWT authentication, role-based authorization
- **Database:** MongoDB (Atlas). Without a connection string it uses a built-in in-memory demo database, so it runs with no setup.
- **Tests:** 17 API tests (`npm test`) run on GitHub Actions; `TEST_MONGO=1 npm test` runs the same tests on a real MongoDB replica set

Docs: [Project plan](docs/PROJECT_PLAN.md) · [System design](docs/SYSTEM_DESIGN.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md)

## Features

| Area | What you can do |
|---|---|
| Sign in | Username and password, show/hide password, keep me signed in, disabled accounts are refused |
| Users (admin) | The administrator creates every account, sets the role, disables, resets passwords, deletes. There is no public sign-up. |
| Dashboard | Sales today and this month, net profit, money owed by customers, stock value, low-stock alerts, 14-day chart, latest invoices, best sellers |
| Livestock | Receive, edit, approve or reject, delete, filter by status |
| Slaughter | Record meat, bones, fat and wastage per animal; yield percentage; stock and cost update automatically |
| Stock | Levels for meat and by-products, alert level, cost per kg (weighted average), manual adjustments with a reason |
| Suppliers | Contacts and how much was bought from each |
| Sales | Point of sale with several products per invoice, discount, part payment, printable invoice |
| Customers | Balances, invoice history, receive payments (oldest invoice is cleared first) |
| Expenses | Nine categories, date and category filters, CSV export |
| Reports | Profit and loss for any period, expenses by category, product profit, top customers, CSV export, print |
| Activity log (admin) | Who did what and when |

### Roles

| Role | Access |
|---|---|
| Administrator | Everything, plus users and the activity log |
| Manager | Livestock, slaughter, stock, suppliers, customers, sales, expenses, reports |
| Cashier | Sales, customers, payments and stock levels. Never sees costs, profit or expenses. |

The role is checked on the server for every request. Hiding a menu item is only for convenience.

## Run on your computer

Needs Node.js 20.19 or newer.

    npm run install:all
    npm run dev          # API on :3000, website on http://localhost:5173

With no `backend/.env`, the API uses the in-memory demo database and fills it with sample data every time it starts.

Demo logins (local only): `admin / admin123`, `manager / manager123`, `cashier / cashier123`

To use MongoDB locally, copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`.

Other commands:

    npm test             # API tests
    npm start            # build the website and serve everything from one server on :3000

## Folders

    backend/
      server.js            starts the API
      api/index.js         entry point for Vercel
      src/app.js           Express app, security headers, routes
      src/db/              mongo.js (MongoDB) and memory.js (demo database), same interface
      src/routes/          one file per resource
      src/services/        money calculations, ids, first-run setup, demo data
      src/middleware/      authentication, role checks, transactions and audit log
      test/                API tests
    frontend/
      src/pages/           one file per screen
      src/components/      layout, charts, modal, shared pieces
      src/lib/             API client, data cache, auth, formatting
      vercel.json          build settings, API forwarding, security headers
    docs/                  plan, design, security, deployment

## Deploy

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). In short: MongoDB Atlas for the database, one Vercel project for `backend` and one for `frontend`.
