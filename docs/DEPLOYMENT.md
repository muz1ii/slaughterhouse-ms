# Deployment (Vercel + MongoDB Atlas)

Two Vercel projects are made from this one repository. The browser only talks to the frontend address; the frontend forwards `/api/...` to the backend (see `frontend/vercel.json`), so there is no CORS setup to get wrong.

## 1. Database
1. Create a free cluster at mongodb.com/atlas.
2. Add a database user with access to this database only.
3. Network access: allow `0.0.0.0/0` (Vercel has no fixed address).
4. Copy the connection string (`mongodb+srv://...`).

## 2. Backend project
Vercel > Add New Project > this repository > **Root Directory: `backend`**. Environment variables:

| Name | Value |
|---|---|
| `MONGODB_URI` | the Atlas connection string |
| `JWT_SECRET` | random text, 32 characters or more |
| `ADMIN_PASSWORD`, `MANAGER_PASSWORD`, `STAFF_PASSWORD` | 10 characters or more each. They are used only on the very first start to create the three starter accounts. |

Deploy and open `https://YOUR-BACKEND.vercel.app/api/health`. It should answer `{"ok":true,"db":"mongodb",...}`.

## 3. Frontend project
Vercel > Add New Project > same repository > **Root Directory: `frontend`**. The build settings come from `frontend/vercel.json` (Vite, `npm run build`, output `dist`).

Open `frontend/vercel.json` and make sure the first rewrite points to your backend address:

    "destination": "https://YOUR-BACKEND.vercel.app/api/:path*"

Commit and push if you changed it.

## 4. First sign-in
Sign in as `admin` with `ADMIN_PASSWORD`, open **Users** and create the real accounts for the manager and cashiers. Then change or disable the starter `manager` and `cashier` accounts.

## Checklist before the demo
- [ ] `/api/health` answers `ok` and shows `"db":"mongodb"`
- [ ] You can sign in as admin, manager and cashier on the live address
- [ ] Cashier does not see Expenses, Reports or Users
- [ ] A new sale reduces stock and appears on the dashboard
- [ ] `.env` is not in the repository
- [ ] `ALLOW_RESET` is not set (so "Reset demo data" is switched off live)

## Existing data
Earlier versions stored users as `{ _id: username, hash, role }`. The new version reads those accounts as they are, so nothing needs to be migrated. Accounts without a name show their username; the administrator can set the name from the Users page.
