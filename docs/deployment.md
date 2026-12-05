# Deployment guide (Atlas + Railway + Vercel + GitHub Actions)

None of the services used here asks for a credit card at sign-up.

| Piece | Host | URL shape |
|---|---|---|
| Database | MongoDB Atlas (M0) | `mongodb+srv://…` |
| Images | Cloudinary | `res.cloudinary.com/…` |
| API (Express + Socket.IO) | Railway (Docker) | `https://<service>.up.railway.app` |
| Web app (Angular) | Vercel (Hobby) | `https://<project>.vercel.app` |
| CI/CD | GitHub Actions | |

> `render.yaml` is kept as an alternative API host (Render and Hugging Face Docker Spaces asked for a card / paid plan on our accounts). `backend/Dockerfile` works on any container platform.

## 1. MongoDB Atlas
1. https://cloud.mongodb.com → a free **M0** cluster.
2. *Security → Database & Network Access*: add a database user; the IP access list must contain `0.0.0.0/0`.
3. *Clusters → Connect → Drivers*: copy the `mongodb+srv://…` string. This is `MONGO_URI`.

## 2. Cloudinary
*Settings → API Keys*: build `cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>`. This is `CLOUDINARY_URL`.

## 3. Railway (API)
1. https://railway.com → **Login with GitHub** (no card; new accounts get a free trial of 30 days or $5 of usage).
2. **New Project → Deploy from GitHub repo** → `final-project`.
3. Service → **Settings → Source → Root Directory** = `backend`. Railway then builds `backend/Dockerfile`.
4. **Variables → Raw Editor** (ENV format):
   ```
   NODE_ENV=production
   PORT=7860
   MONGO_URI=<Atlas connection string>
   DB_NAME=siarhub
   JWT_SECRET=<40+ random characters>
   CLOUDINARY_URL=<cloudinary://key:secret@cloud>
   FRONTEND_ORIGIN=<your Vercel URL>
   COOKIE_SAMESITE=lax
   ```
5. **Settings → Deploy → Wait for CI** = on, so Railway only deploys commits whose GitHub Actions checks pass.
6. **Settings → Networking → Generate Domain** (port `7860`). Current API: https://final-project-production-296b4e95.up.railway.app
7. Check `<domain>/api/health` → `"status":"ok"` with the database `connected`.

The container runs `node scripts/migrate.js up && node server.js`, so migrations apply on every deploy.

**Troubleshooting (Deploy Logs):** `uri ... got "undefined"` means the variables are missing; `bad auth : authentication failed` means the user/password in `MONGO_URI` is wrong (reset the Atlas user password with *Autogenerate* so it has no special characters).

## 4. Vercel (web app)
Live: **https://siarhub.vercel.app** (project `siarhub`).

First deploy, from the `frontend/` folder:
```bash
npx vercel@latest login              # human step: approve the device code in the browser
npx vercel@latest link --yes --project siarhub
npx vercel@latest deploy --prod --yes
```
`frontend/vercel.json` supplies the build command, the output folder, the `/api/*` rewrite to Railway and the security headers. After that, GitHub Actions redeploys production on every push to `main` that passes CI.

**Token for CI:** https://vercel.com/account/settings/tokens → *Create Token* (scope: your account) → add it as the GitHub secret `VERCEL_TOKEN`. The project and org IDs are already in the workflow.

## 5. GitHub Actions
Repository → *Settings → Secrets and variables → Actions*:

| Type | Name | Value |
|---|---|---|
| Secret | `VERCEL_TOKEN` | Vercel access token |
| Variable | `API_URL` | `https://final-project-production-296b4e95.up.railway.app` (optional, this is the default) |
| Variable | `FRONTEND_URL` | `https://siarhub.vercel.app` (optional, this is the default) |

Pushing to `main` runs the tests; once they pass, Railway deploys the API (Wait for CI) and the workflow deploys the web app with the Vercel CLI, waits for `/api/health` and smoke-tests the site.

## 6. Demo data
With `backend/.env` pointing at Atlas (`DB_NAME=siarhub`):
```bash
cd backend
npm run migrate && npm run seed
```
Demo accounts: `admin@siarhub.com / Admin@12345`, `moderator@siarhub.com / Moder@12345`, `user@siarhub.com / User@12345` and `buyer@siarhub.com / Buyer@12345` (two normal users; each buys and sells).

## 7. Before the defense
* Open `/api/health` before the demo, and check the Railway trial has credit left.
* Log in with all three demo accounts on the live URL.
