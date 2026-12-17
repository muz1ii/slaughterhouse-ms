# Security review
## Done
| Area | Measure |
|---|---|
| Passwords | bcrypt hashes. In production the three account passwords must come from environment variables (min 10 characters); no default passwords are accepted. |
| Sessions | Signed JWT (HS256 only), 12 h expiry. The server refuses to start in production without a `JWT_SECRET` of 24+ characters. |
| Authorization | Role checked on every API route on the server. Hiding buttons is not relied on. Tested (cashier gets 403 on expenses). |
| Brute force | After 5 failed logins per IP and username, login is blocked for 15 minutes (stored in the database). |
| Input | Every field is validated for type, range and length on the server. Values used in database queries are converted to strings or numbers, which blocks NoSQL operator injection. |
| XSS | Text fields are HTML-escaped before saving; tested. The frontend also sends a Content-Security-Policy. |
| CORS | Only the frontend address in `FRONTEND_ORIGIN` may call the API from a browser; tested. |
| Headers | nosniff, frame denial, no referrer, HSTS; `X-Powered-By` removed. |
| Data integrity | Stock, slaughter and sale changes run in database transactions. Audit log records who changed what. |
| Secrets | `.env` and database files are git-ignored. Secrets live only in Vercel environment variables. |

## Known limits (be ready to explain)
- The CSP still allows inline scripts because the page uses inline handlers. Moving them to a script file would remove this.
- The token is kept in `sessionStorage`, so a script injection would be able to read it; escaping and the CSP reduce that risk.
- There is no screen to manage users or reset passwords; accounts are created from environment variables on first start.
- The rate limiter is per IP and username, so a determined attacker with many IPs is not stopped.
