# Security review
## Done
| Area | Measure |
|---|---|
| Passwords | bcrypt hashes. In production the three account passwords must come from environment variables (min 10 characters); no default passwords are accepted. |
| Sessions | Signed JWT (HS256 only), 12 h expiry. The server refuses to start in production without a `JWT_SECRET` of 24+ characters. |
| Accounts | One admin only. The admin creates Manager and Staff users and can reset their passwords; a reset or delete signs that user out immediately. |
| Authorization | Role checked on every API route on the server. Hiding buttons is not relied on. Tested (cashier gets 403 on expenses). |
| Brute force | No lockout. A failed login is delayed by 0.5 second to slow down guessing. |
| Input | Every field is validated for type, range and length on the server. Values used in database queries are converted to strings or numbers, which blocks NoSQL operator injection. |
| XSS | React escapes everything it displays. The frontend also sends a Content-Security-Policy that allows scripts only from the site itself. |
| CORS | Only the frontend address in `FRONTEND_ORIGIN` may call the API from a browser; tested. |
| Headers | nosniff, frame denial, no referrer, HSTS; `X-Powered-By` removed. |
| Data integrity | Stock, slaughter and sale changes run in database transactions. Audit log records who changed what. |
| Secrets | `.env` and database files are git-ignored. Secrets live only in Vercel environment variables. |

## Known limits (be ready to explain)
- The token is kept in `sessionStorage`, so a script injection would be able to read it; escaping and the CSP reduce that risk.
- With no lockout, a weak admin password could be guessed over time; use a long one.
