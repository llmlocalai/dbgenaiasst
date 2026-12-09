# Setting up the database, GitHub sign-in and the Claude API (dbgenaiquest)

Do these once. The app runs without any of them; each one switches on a feature.

| Feature | Needs |
|---|---|
| Progress sync across devices, graded attempts | `DATABASE_URL` (Neon, its own project) |
| Sign in with GitHub | `GITHUB_ID`, `GITHUB_SECRET`, `AUTH_SECRET` |
| Live AI tutor | `ANTHROPIC_API_KEY` |

## 1. Dedicated Neon database (free plan)

Use a NEW Neon project for this app, not the CCDV-P one.

Option A (recommended, sets Vercel variables for you):
1. vercel.com → project **dbgenaiquest** → **Storage** → **Create Database** → **Neon** (Serverless Postgres) → plan **Free**.
2. Name it `dbgenaiquest`, region **US East (Washington, D.C. / iad1)** to sit next to Vercel's default functions region.
3. Connect it to the dbgenaiquest project for Production, Preview and Development. Vercel adds `DATABASE_URL` and `POSTGRES_URL`.
4. For local runs: in the Neon console (Vercel Storage → Open in Neon) → **Connect** → copy the **pooled** connection string (host contains `-pooler`).

Option B: neon.com → New project `dbgenaiquest` → Connect → copy the pooled string, then add it in Vercel → Settings → Environment Variables as `DATABASE_URL`.

Nothing else: the app creates its `dbg_` tables on the first request.

## 2. GitHub sign-in (same code as CCDV-P, new OAuth Apps)

CCDV-P's client id/secret cannot be reused (its redirect URIs point at its own site). Create ONE new OAuth App:

GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**
- Application name: `dbgenaiquest`; Homepage URL: `https://dbgenaiquest.vercel.app/`
- **Redirect URIs** (GitHub's form allows up to 10): `https://dbgenaiquest.vercel.app/api/auth/callback/` and, via **Add redirect URI**, `http://localhost:3000/api/auth/callback/` (keep the trailing slashes).
- Leave wildcard matching and Device Flow off; "Expire user access tokens" can stay on (the token is used once at sign-in).
- Register, copy the Client ID, **Generate a new client secret**, copy it once. Use the same pair locally and in Vercel.

Make an `AUTH_SECRET` in PowerShell:

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

## 3. Claude API key

1. platform.claude.com (Claude Console) → **API keys** → **Create key**, name it `dbgenaiquest`.
2. Console → **Billing / Limits**: set a monthly spend limit. The API is pay-as-you-go (it is not part of a free tier), so the limit is your cost cap.
3. Optional: `TUTOR_MODEL=claude-haiku-5-5` (cheapest) or `claude-sonnet-5-5`; the default is `claude-opus-5-5`.

## 4. Local `.env.local` (project root, never committed)

```
ANTHROPIC_API_KEY=sk-ant-...
TUTOR_MODEL=claude-sonnet-5-5
GITHUB_ID=<OAuth app client id>
GITHUB_SECRET=<OAuth app secret>
AUTH_SECRET=<from step 2>
AUTH_ALLOWED_LOGINS=<your GitHub login>
DATABASE_URL=<pooled Neon string>
```

Then `npm run dev`, open http://localhost:3000/progress/ and sign in.

## 5. Vercel (Production)

Vercel → dbgenaiquest → Settings → Environment Variables:
`GITHUB_ID` / `GITHUB_SECRET` (same OAuth app), `AUTH_SECRET` (a different value from local is fine), `AUTH_ALLOWED_LOGINS`, `ANTHROPIC_API_KEY`, optional `TUTOR_MODEL`. `DATABASE_URL` is already there if you used Option A. Then Deployments → Redeploy.

## 6. Check

- `/api/health/` returns OK.
- `/progress/` → Sign in with GitHub → back at `/progress/?auth=ok`.
- Answer a practice question; after ~30 s table `dbg_answer_attempt` (Neon → Tables) has a row.
- Ask the tutor something; the reply streams without the "offline" note.
