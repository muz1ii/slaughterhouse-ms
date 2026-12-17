# Slaughterhouse Management System
Separate frontend and backend. Frontend: HTML/JS. Backend: Node.js, Express, MongoDB. Login with three roles.
Docs: [Project plan](docs/PROJECT_PLAN.md) · [System design](docs/SYSTEM_DESIGN.md) · [Security](docs/SECURITY.md)

## Folders
    backend/    REST API, database code, tests, Vercel config
    frontend/   the website (index.html, config.js, Vercel config)
    docs/       plan, design, security

## Run on your computer
    cd backend
    npm install
    # copy .env.example to .env and set MONGODB_URI
    npm test
    npm start          # open http://localhost:3000 (the backend also serves the frontend)
Demo logins (local only): `admin/admin123`, `manager/manager123`, `cashier/cashier123`.

## Deploy on Vercel (two projects from this one repository)
1. **Database:** create a free cluster at mongodb.com/atlas, add a database user, allow network access from 0.0.0.0/0, and copy the connection string.
2. **Backend:** Vercel > Add New Project > this repo > set **Root Directory** to `backend`. Add the variables listed in `backend/.env.example` (leave `FRONTEND_ORIGIN` for later). Deploy and copy the address.
3. **Frontend:** put the backend address in `frontend/config.js` (`window.API_URL = '...'`), commit and push. Add another Vercel project from the same repo with **Root Directory** `frontend`. Deploy and copy its address.
4. **Connect them:** in the backend project set `FRONTEND_ORIGIN` to the frontend address (no slash at the end) and redeploy the backend.

## Before going live (checklist)
- Set strong, different `ADMIN_PASSWORD`, `MANAGER_PASSWORD`, `STAFF_PASSWORD` and a random `JWT_SECRET` (32+ characters) in the backend Vercel project. Never commit `.env`.
- The first request seeds demo data and creates the three accounts. Change the passwords again from your own system if you later move to real data.
- In MongoDB Atlas, use a database user with access to this database only.
- `frontend/vercel.json` allows API calls to `*.vercel.app`. If you use a custom domain for the backend, add it to `connect-src` there.
- Data reset is disabled in production unless `ALLOW_RESET=true`; leave it unset.
