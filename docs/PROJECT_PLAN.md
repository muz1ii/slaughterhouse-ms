# Project plan

**Problem:** Slaughterhouses track animals, stock, sales and costs on paper, so owners lack a live view of stock and profit and lose money to errors, wastage and unpaid credit.

**Goal:** A web system that records livestock intake, slaughter yields, meat stock, sales, payments and expenses, and calculates profit automatically.

**Users:** Administrator/owner, manager, cashier.

## Scope
In: sign in and roles, user management by the administrator, livestock, suppliers, slaughter, stock, customers, sales and invoices, payments, expenses, profit and loss reports, dashboard, activity log, mobile layout, CSV export, printing.
Out (future): PDF export, multi-branch, supplier payments, SMS notifications, returns and voided invoices.

## User stories
- As the owner I create accounts for my staff and decide what each person can see.
- As a manager I record an animal, approve it, record what it yielded, and see stock update.
- As a cashier I sell several cuts on one invoice, take part payment, and print the bill, without seeing costs.
- As the owner I see sales, expenses and net profit for any period, and who still owes me money.

## Work breakdown and schedule
| Week | Work | Output |
|---|---|---|
| 1 | Requirements, user stories, scope | This plan |
| 2 | Database and API design | SYSTEM_DESIGN.md |
| 3 | Backend: auth, users, livestock, slaughter, stock | REST API with tests |
| 4 | Backend: sales, payments, expenses, reports, activity log | REST API with tests |
| 5 | React frontend: all screens, mobile layout | Working UI |
| 6 | Testing, documentation, deployment | Live site, GitHub repository |

## Risks
| Risk | Mitigation |
|---|---|
| Stock and money going out of sync | Database transactions; rules enforced on the server; automated tests |
| Unauthorised access | Hashed passwords, signed tokens, role check on every route, accounts can be disabled at once |
| Data loss | MongoDB Atlas backups |
| Slow screens | Code splitting, cached lists, no external fonts, small chart code |

## Definition of done
All features in the README work, `npm test` passes, the repository is on GitHub, the site is live.
