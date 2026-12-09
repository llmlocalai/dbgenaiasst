# Deployment

The app deploys to Vercel from the GitHub repository `llmlocalai/AIP-C01` (Vercel project `aip-c01`). Pushing to `main` triggers a production build.

## 1. Vercel project

- Framework preset: Next.js. Build command `npm run build`, output handled by Next.js. Node 20 or later.
- The app builds and runs with no environment variables (local-only mode).

## 2. GitHub sign-in (reuses the CCDV-P implementation)

A GitHub OAuth App allows only one callback URL, so create a separate OAuth App for this site rather than editing the CCDV-P one:

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
2. Homepage URL: `https://<your-aip-c01-domain>/`
3. Authorization callback URL: `https://<your-aip-c01-domain>/api/auth/callback/` (keep the trailing slash; the app uses `trailingSlash: true`).
4. Copy the client id and generate a client secret.

Set in Vercel (Production, and Preview if wanted):

| Variable | Value |
|---|---|
| `GITHUB_ID` | OAuth App client id |
| `GITHUB_SECRET` | OAuth App client secret |
| `AUTH_SECRET` | A long random string (for example 48 random bytes, base64). Do not reuse the CCDV-P value |
| `AUTH_ALLOWED_LOGINS` | Optional. Comma-separated GitHub logins allowed to sign in |

## 3. Database (sync, events, graded attempts)

Add a Neon Postgres database through the Vercel Marketplace (or any Postgres with a Neon-compatible serverless URL) and set `DATABASE_URL` (or `POSTGRES_URL`). Tables are created on first request. It can share the CCDV-P database: every table here is prefixed `aip_`.

## 4. AI tutor

Set `ANTHROPIC_API_KEY` (from the Claude Console). Optional `TUTOR_MODEL` overrides the default `claude-opus-5-5`. When sign-in is configured, only signed-in users can call the live tutor; others get the offline answer.

## 5. Verify

- `https://<domain>/api/health/` returns OK.
- `/progress/` shows "Sign in with GitHub"; signing in returns to `/progress/?auth=ok`.
- Answer a practice question, wait about 30 seconds, and check `aip_answer_attempt` has a row.
- Ask the tutor a question; the reply should stream and not show the offline note.

## Local production check

```powershell
npm run build
npx next start -p 3100
```
