# Deployment

The app deploys to Vercel from the GitHub repository `llmlocalai/dbgenaiasst` (Vercel project `dbgenaiquest`). Pushing to `main` triggers a production build.

## 1. Vercel project

- Framework preset: Next.js. Build command `npm run build`, output handled by Next.js. Node 20 or later.
- The app builds and runs with no environment variables (local-only mode).

## 2. GitHub sign-in (reuses the CCDV-P implementation)

A GitHub OAuth App allows only one callback URL, and GitHub rejects a redirect to any other domain. So the CCDV-P and AIP-C01 client id and secret will not work here: create a separate OAuth App for this site:

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
2. Homepage URL: `https://<your-dbgenaiquest-domain>/`
3. Authorization callback URL: `https://<your-dbgenaiquest-domain>/api/auth/callback/` (keep the trailing slash; the app uses `trailingSlash: true`).
4. Copy the client id and generate a client secret.

Set in Vercel (Production, and Preview if wanted):

| Variable | Value |
|---|---|
| `GITHUB_ID` | OAuth App client id |
| `GITHUB_SECRET` | OAuth App client secret |
| `AUTH_SECRET` | A long random string (for example 48 random bytes, base64). Use a new value. Reusing another app's value does not break anything, because each app derives its own keys, but a separate secret limits the damage if one leaks |
| `AUTH_ALLOWED_LOGINS` | Optional. Comma-separated GitHub logins allowed to sign in |

## 3. Database (sync, events, graded attempts)

Add a Neon Postgres database through the Vercel Marketplace (or any Postgres with a Neon-compatible serverless URL) and set `DATABASE_URL` (or `POSTGRES_URL`). Tables are created on first request. It can share the CCDV-P or AIP-C01 database: every table here is prefixed `dbg_`. In Vercel, open the project's Storage tab and connect the existing Neon database; Vercel then adds `DATABASE_URL` and `POSTGRES_URL` for you.

No Blob store is needed. Audio MP3s live in `public/audio/` and diagrams are drawn from the lesson JSON, so Vercel serves both from its CDN with the deployment. The database only holds learner progress.

## 4. AI tutor

Set `ANTHROPIC_API_KEY` (from the Claude Console) in Vercel. For local runs, put it in `.env.local` in the project root (ignored by git). Optional `TUTOR_MODEL` overrides the default `claude-opus-5-5`. When sign-in is configured, only signed-in users can call the live tutor; others get the offline answer.

## 5. Verify

- `https://<domain>/api/health/` returns OK.
- `/progress/` shows "Sign in with GitHub"; signing in returns to `/progress/?auth=ok`.
- Answer a practice question, wait about 30 seconds, and check `dbg_answer_attempt` has a row.
- Ask the tutor a question; the reply should stream and not show the offline note.

## Local production check

```powershell
npm run build
npx next start -p 3100
```
