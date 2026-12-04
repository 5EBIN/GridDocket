# GridKYC

A project-office assistant demo for substation projects. One Next.js app on one Node server. All company, project and figure data is fictional.

## What works
- **Document inbox and review:** PDF or image upload, model extraction through OpenRouter, confidence tiers, code checks (PO match and amount), corrections, approve or reject.
- **Actions:** requirements and minutes become role-assigned tasks after a project manager approves them. Submit, approve, send back, overdue tracking.
- **Project dashboard:** CPI, SPI, EAC, variances and S-curve calculated by code from seeded data.
- **Sign-in and roles:** Better Auth with SQLite; every data route checks the session and role.

Not built: submittals, reports, second-person approvals with MFA, team admin, cloud services.

## Run
Needs Node 22.13+.
1. `cp .env.example .env.local`, then set `OPENROUTER_API_KEY`, `BETTER_AUTH_SECRET` (32+ random characters) and `DEMO_PASSWORD`.
2. `npm install && npm run dev`, then open http://localhost:3000.
3. Sign in as pm@, site@, admin@ or client@example.com with the demo password.

CLI ID check: `node --env-file=.env.local scripts/kyc.mjs id.jpg`

## Seams
| Swap | Where |
|---|---|
| Postgres or Turso | implement `Repo` (`lib/db/types.ts`), select in `lib/db/index.ts`; give Better Auth a matching database in `lib/auth.ts` |
| S3 or Vercel Blob | implement `FileStore` (`lib/storage`); `/api/documents/upload-url` returns the upload target |
| OCR/model provider | `lib/documents.ts`, `lib/llm.ts` |

## Limits
- Local demo: SQLite and local files in `data/` (git-ignored) do not persist on Vercel.
- ID files are not stored; name, number and birth date are masked. Use sample documents only.
- `/api/kyc` and `/api/chat` (the original demo routes) have no sign-in. Do not expose the app publicly as is.
- `scripts/ui-check.py <path-to-griddesk>` checks the built screens against the GridDesk UI map.
