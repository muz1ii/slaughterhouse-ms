# Project plan
**Problem:** Slaughterhouses track animals, stock, sales and costs on paper, so owners lack a live view of stock and profit and lose money to errors and wastage.
**Goal:** A web system that records livestock intake, slaughter yields, meat stock, sales, expenses and payments, and calculates profit automatically.
**Users:** Admin/Owner, Manager, Staff/Cashier.

## Scope
In: login and roles, livestock, slaughter, inventory, customers, sales and invoices, expenses, profit and loss, dashboard, audit log, suppliers, user accounts, period reports, CSV and PDF export.
Out (future): multi-branch, supplier payments module, notifications.

## Work breakdown and schedule
| Week | Work | Output |
|---|---|---|
| 1 | Requirements, user stories, scope | This plan |
| 2 | Database and API design | SYSTEM_DESIGN.md |
| 3 | Backend: auth, livestock, slaughter, inventory | REST API with tests |
| 4 | Backend: sales, payments, expenses, audit | REST API with tests |
| 5 | Frontend screens connected to the API | Working UI |
| 6 | Testing, documentation, deployment | Live site, GitHub repo |

## Risks
| Risk | Mitigation |
|---|---|
| Stock and money going out of sync | Database transactions; server-side rules; automated tests |
| Unauthorised access | Hashed passwords, signed tokens, role checks on every route |
| Data loss on the server | MongoDB Atlas; regular backup of the database |

## Definition of done
All requirements in README work, `npm test` passes, repo is on GitHub, app is live.
