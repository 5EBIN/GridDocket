# GridKYC
1. `cp .env.example .env.local` and put your OpenRouter API key in it
2. `npm install && npm run dev` then open http://localhost:3000
3. CLI version: `node scripts/kyc.mjs id.jpg` (needs OPENROUTER_API_KEY in the environment)

Notes: files are sent to the model through OpenRouter. Non-ID documents, results and questions are stored in `data/` (SQLite + uploads, git-ignored). ID files and ID questions are not stored; name, number and birth date are masked. No login: the server listens on 127.0.0.1 only. Use sample or test IDs.

Swapping storage: implement `Repo` (lib/db) or `FileStore` (lib/storage). Needs Node 22.13+. SQLite does not persist on Vercel.
