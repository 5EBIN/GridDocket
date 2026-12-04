# GridKYC

A project-office assistant demo for power substation projects. It reads incoming documents, checks them with code, sends tasks to the responsible role after human approval, and shows project performance.

All company, project and financial data is fictional.

## Features
- **Document inbox and review:** upload a PDF or image; a model extracts fields with confidence scores; code checks invoices against purchase orders; a person corrects, approves or rejects.
- **Requirements to tasks:** an approved client requirements document or meeting minutes becomes role-assigned actions with due dates and overdue tracking.
- **Project dashboard:** CPI, SPI, estimate at completion, variances and S-curve, calculated by code from seeded data.
- **Questions about a document:** answers include the quoted line, to be checked against the source.
- **Identity checks:** expiry, age and completeness for site access. ID files are not stored.
- **Sign-in and roles:** project manager, site/documents, org admin and read-only client.

## Architecture
One Next.js app on one Node server. The model API is the only outside service.

```mermaid
flowchart LR
  B[Browser] --> N[Next.js pages and API routes]
  N --> A[Better Auth]
  N --> R[Code checks and KPIs]
  N --> D[(SQLite)]
  N --> F[Local file store]
  N --> M[OpenRouter models]
```

**Document flow:** upload → store → read and extract → validate in code → human review → post tasks.

**Stack:** Next.js (App Router), React, TypeScript, `node:sqlite`, Better Auth, OpenAI SDK pointed at OpenRouter.

## Run locally
Needs Node 22.13 or later.

```bash
cp .env.example .env.local   # set OPENROUTER_API_KEY, BETTER_AUTH_SECRET (32+ random characters), DEMO_PASSWORD
npm install
npm run dev                  # http://localhost:3000
```

Sign in as `pm@example.com`, `site@example.com`, `admin@example.com` or `client@example.com` with your `DEMO_PASSWORD`.

## Try it
1. As the project manager, open **Document inbox** and click **Sample: Client requirements**.
2. Review the extracted items and approve.
3. Open **Actions** to see the tasks; sign in as site to submit one.
4. Click **Sample: Invoice with PO typo** to see the purchase order check.

CLI ID check: `node --env-file=.env.local scripts/kyc.mjs id.jpg`

## Extending
| To swap | Change |
|---|---|
| Database (Postgres, Turso) | implement `Repo` in `lib/db`; update the auth database in `lib/auth.ts` |
| File storage (S3, Vercel Blob) | implement `FileStore` in `lib/storage` |
| OCR or model provider | `lib/documents.ts`, `lib/llm.ts` |

## Limitations
- A demo for local use, not production. SQLite and local files do not persist on serverless hosts such as Vercel.
- `/api/kyc` and `/api/chat` have no sign-in. Do not expose the app publicly as it is.
- Documents are sent to third-party models. Use sample documents only.
- No automated test suite yet.
- Not built: submittals, reports, MFA and second-person approvals, team administration.
