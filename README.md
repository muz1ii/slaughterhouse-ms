# Slaughterhouse Management System
Separate frontend and backend. Frontend: React (Vite). Backend: Node.js, Express, MongoDB. One admin creates Manager and Staff accounts; each role gets its own portal.
Docs: [Project plan](docs/PROJECT_PLAN.md) · [System design](docs/SYSTEM_DESIGN.md) · [Security](docs/SECURITY.md)

## Folders
    backend/    REST API, database code, tests, Vercel config
    frontend/   React website (src/, Vercel config)
    docs/       plan, design, security

## Run on your computer
    cd frontend && npm install && npm run build
    cd ../backend && npm install
    # copy .env.example to .env and set MONGODB_URI
    npm test
    npm start          # open http://localhost:3000 (the backend also serves the built frontend)
    # live editing: run `npm start` in backend, then `npm run dev` in frontend (http://localhost:5173)
Demo logins (local only): `admin/admin123`, `manager/manager123`, `cashier/cashier123`.

## Deploy on Vercel (two projects from this one repository)
1. **Database:** create a free cluster at mongodb.com/atlas, add a database user, allow network access from 0.0.0.0/0, and copy the connection string.
2. **Backend:** Vercel > Add New Project > this repo > set **Root Directory** to `backend`. Add the variables listed in `backend/.env.example` (leave `FRONTEND_ORIGIN` for later). Deploy and copy the address.
3. **Frontend:** the backend address is set in `frontend/src/api.js` (or the `VITE_API_URL` variable). Add another Vercel project from the same repo with **Root Directory** `frontend` (`vercel.json` already sets the Vite build). Deploy and copy its address.
4. **Connect them:** in the backend project set `FRONTEND_ORIGIN` to the frontend address (no slash at the end) and redeploy the backend.

## Before going live (checklist)
- Set strong, different `ADMIN_PASSWORD`, `MANAGER_PASSWORD`, `STAFF_PASSWORD` and a random `JWT_SECRET` (32+ characters) in the backend Vercel project. Never commit `.env`.
- There is only one admin. The admin creates Manager and Staff accounts in the Users page. There is no login lockout; failed logins are delayed by half a second instead.
- The first request seeds demo data and creates the three accounts (delete the demo `manager` and `cashier` accounts from the Users page if you do not need them). Change the passwords again from your own system if you later move to real data.
- In MongoDB Atlas, use a database user with access to this database only.
- `frontend/vercel.json` allows API calls to `*.vercel.app`. If you use a custom domain for the backend, add it to `connect-src` there.
- Data reset is disabled in production unless `ALLOW_RESET=true`; leave it unset.
