# Security review

## Done
| Area | Measure |
|---|---|
| Passwords | bcrypt hashes, 8 to 72 characters for new passwords. In production the three starter passwords must come from environment variables (10+ characters). Login takes the same time whether or not the username exists. |
| Sessions | Signed JWT (HS256 only), 12 hour expiry. The server refuses to start in production without a `JWT_SECRET` of 24+ characters. |
| Accounts | Only the administrator creates accounts. Disabling or deleting an account blocks its existing tokens within seconds. The last active admin cannot be removed. |
| Authorization | Role checked on every API route on the server and tested (cashier gets 403 on expenses, livestock, users, reports). Cashier responses have cost and profit removed. |
| Input | Every field is validated for type, range and length on the server. Values used in queries are converted to strings or numbers, which blocks NoSQL operator injection (tested). |
| XSS | React escapes everything it displays. Text is stored as typed, and the page sends a Content-Security-Policy that blocks other origins. |
| CORS | The browser talks to its own address; `/api` is forwarded by the host. The API only allows other origins if they are listed in `FRONTEND_ORIGIN`. |
| Headers | nosniff, frame denial, no referrer, HSTS, CSP; `X-Powered-By` removed. |
| Data integrity | Stock, slaughter, sale and payment changes run in database transactions with their activity-log entry. |
| Secrets | `.env` is git-ignored. Secrets live only in Vercel environment variables. |

## Known limits (be ready to explain)
- **No login lockout.** On request, the earlier "5 wrong attempts blocks login for 15 minutes" rule was removed. Passwords are bcrypt-hashed and the minimum length is enforced, but a determined attacker could still try many passwords. A gentle rate limit per IP would be the next step.
- The token is kept in browser storage so you stay signed in. A script injection could read it; React escaping and the CSP reduce that risk. The alternative is an HttpOnly cookie, which needs CSRF protection.
- The CSP still allows inline styles and scripts for the small theme snippet in `index.html`.
- Sales cannot be voided or returned yet; a mistake is corrected with a stock adjustment and a note in the activity log.
