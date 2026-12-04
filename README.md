# GridKYC
1. `cp .env.example .env.local` and put your OpenRouter API key in it
2. `npm install && npm run dev` then open http://localhost:3000
3. CLI version: `node scripts/kyc.mjs id.jpg` (needs OPENROUTER_API_KEY in the environment)

Notes: files are sent to the model and not stored or logged. Use sample or test IDs. For production add auth, rate limits, retention rules and a human review queue.
