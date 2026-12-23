# Production Deployment & Environment Variables (Vercel + Supabase)

This app runs on **React + Vite + TypeScript** with:
- Express backend (`server.ts`) for local development and long-running Node servers.
- Vercel serverless functions (`api/*.ts` + `vercel.json`) for GitHub → Vercel deployments.
- Shared backend logic in `server/backend.ts`.

## Generating Role Password Hashes (No Default Passwords)

No default or plaintext passwords exist anywhere in source code. Generate a salted `scrypt` hash for each of the three roles (`owner`, `friend`, `relative`) from your own terminal:

```bash
npm run hash-password
```

The prompt hides your input and prints a value formatted as `scrypt:<saltHex>:<hashHex>`. Do **not** paste plaintext passwords into chat or commit them to Git.

## Required Vercel Environment Variables

Set these in **Vercel → Project Settings → Environment Variables** (Production & Preview):

| Variable | Visibility | Required | Description |
| --- | --- | --- | --- |
| `SESSION_SECRET` | **Server only** | **Yes** | Random signing key (`>= 16` chars; 32+ bytes recommended). Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `AUTH_OWNER_USERNAME` | Server | Optional | Custom login username for the owner role (defaults to `owner`). Must be unique across roles. |
| `AUTH_OWNER_PASSWORD_HASH` | **Server only** | **Yes** | Salted hash from `npm run hash-password` (`scrypt:<saltHex>:<hashHex>`). |
| `AUTH_FRIEND_USERNAME` | Server | Optional | Custom login username for the friend role (defaults to `dugona`). Must be unique across roles. |
| `AUTH_FRIEND_PASSWORD_HASH` | **Server only** | **Yes** | Salted hash from `npm run hash-password`. |
| `AUTH_RELATIVE_USERNAME` | Server | Optional | Custom login username for the relative role (defaults to `qarindosh`). Must be unique across roles. |
| `AUTH_RELATIVE_PASSWORD_HASH` | **Server only** | **Yes** | Salted hash from `npm run hash-password`. |
| `SUPABASE_URL` | Server | **Yes** | `https://<project-ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | **Server only** | **Yes** | Rotated Supabase secret key (`sb_secret_...`). *(Legacy `SUPABASE_SERVICE_ROLE_KEY` is accepted as fallback.)* **Never prefix with `VITE_`.** |
| `SUPABASE_PUBLISHABLE_KEY` | Server / Public | Recommended | Supabase publishable key (`sb_publishable_...`). |
| `SUPABASE_JWKS_URL` | Server | Recommended | `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json` (used by the optional `verifySupabaseJwt` helper). |
| `VITE_SUPABASE_URL` | **Public (browser)** | Recommended | Same URL as `SUPABASE_URL` — enables Supabase Realtime Broadcast pings on the owner dashboard. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | **Public (browser)** | Recommended | Same value as `SUPABASE_PUBLISHABLE_KEY` — safe for browser use with RLS enabled. |

> **Security notice:** If a Supabase secret key was ever pasted into chat or committed anywhere, rotate it immediately in **Supabase Dashboard → Settings → API Keys** before deploying.

## Behavior When Config Is Missing
- **Production (`NODE_ENV=production` or `VERCEL`):**
  - Missing/short `SESSION_SECRET` or missing/malformed `AUTH_*_PASSWORD_HASH` (or duplicate usernames) causes Express startup to exit immediately, and Vercel API endpoints return HTTP `503`.
  - Missing `SUPABASE_URL` or `SUPABASE_SECRET_KEY` causes data/storage API endpoints to return HTTP `503` (never silently falls back to temporary/local storage).
  - `GET /api/health` returns HTTP `503` with non-secret flags (`sessionSecretConfigured`, `authConfigured`, `configuredRoles`, `supabaseConfigured`).
- **Local development (`npm run dev`):**
  - Uses local `data/wishes.json` / `data/gifts.json` if Supabase keys are unset, and requires `AUTH_*_PASSWORD_HASH` values in `.env.local` for login (returns `503` otherwise — no default passwords).

## Rate Limiter Limitations on Vercel Serverless
The built-in login rate limiter (`server/backend.ts`) uses an in-memory `Map` per runtime instance:
- Cold starts clear the counters.
- Concurrent requests or multi-region invocations do not share state across instances.
- Under heavy floods, the map evicts oldest entries at `5,000` keys.

**Recommended production upgrades:**
1. **Vercel WAF / Firewall Rate Limiting** on `POST /api/auth/login` (edge-level, blocks traffic before serverless execution).
2. **Upstash Redis + `@upstash/ratelimit`** (shared HTTP-based sliding window across all serverless instances and regions).
3. **Supabase Auth** (if migrating later: built-in auth rate limiting, managed password hashing, and optional MFA).

## Supabase Database Setup (Do Only After Review)
1. Link CLI from your own terminal:
   ```bash
   npx supabase login
   npx supabase link --project-ref cyopoeezcvqjfnednmzp
   npx supabase db push --dry-run --remote
   ```
2. Add your production Vercel URL to `auth.additional_redirect_urls` in `supabase/config.jsonc` before pushing config.
3. After reviewing the dry run, push:
   ```bash
   npx supabase db push --yes --remote
   npx supabase config push --yes
   ```

## Final Pre-Deployment Checklist
- [ ] Rotate the previously exposed `SUPABASE_SECRET_KEY` in Supabase Dashboard.
- [ ] Generate three unique, strong passwords (12+ chars) and compute hashes via `npm run hash-password`.
- [ ] Change `AUTH_OWNER_USERNAME` (optional, recommended so the owner login username is not `owner`).
- [ ] Add all required env vars above to Vercel (Production & Preview).
- [ ] Review `npx supabase db push --dry-run --remote`, then push schema/RLS/bucket migration and `Abdullo` seed rows.
- [ ] Add the production Vercel URL to `supabase/config.jsonc` (`auth.additional_redirect_urls`) and push config.
- [ ] Configure Vercel WAF rate limiting or Upstash Redis for distributed login brute-force protection.
- [ ] Confirm `GET /api/health` on the deployed URL returns HTTP `200` with `"status": "ready"`.
- [ ] Smoke-test login for `friend`, `relative`, and `owner`, wish/gift creation, and owner Realtime refresh.
- [ ] (Recommended cleanup) Remove unused `firebase` dependency to clear transitive `@grpc/grpc-js` audit advisories.

## Local Verification Commands
- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npm run build` — Production Vite frontend build (`dist/`)
- `npx --yes tsx --test src/utils/celebration.test.ts firestore.rules.test.ts server/backend.test.ts` — Unit & backend tests
