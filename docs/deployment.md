# Deployment guide (Atlas + Hugging Face Spaces + Vercel + GitHub Actions)

Every service used here has a free tier that **does not require a credit card**.

| Piece | Host | URL shape |
|---|---|---|
| Database | MongoDB Atlas (M0) | `mongodb+srv://…` |
| Images | Cloudinary | `res.cloudinary.com/…` |
| API (Express + Socket.IO) | Hugging Face Spaces, Docker SDK | `https://<hf-user>-siarhub-api.hf.space` |
| Web app (Angular) | Vercel (Hobby) | `https://<project>.vercel.app` |
| CI/CD | GitHub Actions | |

> `render.yaml` is kept as an alternative API host (Render requires card verification on some accounts). `backend/Dockerfile` also works on any container platform.

## 1. MongoDB Atlas
1. https://cloud.mongodb.com → a free **M0** cluster.
2. *Security → Database & Network Access*: add a database user; the IP access list must contain `0.0.0.0/0`.
3. *Clusters → Connect → Drivers*: copy the `mongodb+srv://…` string. This is `MONGO_URI`.

## 2. Cloudinary
*Settings → API Keys*: build `cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>`. This is `CLOUDINARY_URL`.

## 3. Hugging Face Spaces (API)
1. Sign up at https://huggingface.co/join (e-mail only, no card).
2. **New Space** (https://huggingface.co/new-space):
   * Space name: `siarhub-api`
   * SDK: **Docker** → *Blank* template
   * Hardware: **CPU basic · free**
   * Visibility: **Public** (the API must be reachable by the browser; secrets stay private)
3. Space → **Settings → Variables and secrets → New secret**, one per row:

   | Name | Value |
   |---|---|
   | `MONGO_URI` | Atlas connection string |
   | `DB_NAME` | `siarhub` |
   | `JWT_SECRET` | a random string of 40+ characters |
   | `CLOUDINARY_URL` | Cloudinary URL |
   | `FRONTEND_ORIGIN` | your Vercel URL, e.g. `https://siarhub.vercel.app` |
   | `COOKIE_SAMESITE` | `lax` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | optional (Brevo etc.) |

4. **Access token for CI:** your avatar → *Settings → Access Tokens → Create new token* → type **Write** → copy it. This is the GitHub secret `HF_TOKEN`.
5. The API URL is `https://<hf-user>-siarhub-api.hf.space` (shown under *⋯ → Embed this Space → Direct URL*). Check `…/api/health` once deployed.

The container runs `node scripts/migrate.js up && node server.js`, so migrations apply on every deploy. A free Space sleeps after 48 h without traffic and wakes up on the next request.

## 4. Vercel (web app)
1. Put your API host in:
   * `frontend/vercel.json`: the `/api/:path*` rewrite destination
   * `frontend/src/environments/environment.ts`: `socketUrl`
2. https://vercel.com → **Add New Project** → import the repo → **Root Directory: `frontend`** → Deploy. Build settings come from `vercel.json`.
3. *Settings → Git → Deploy Hooks* → create a hook for branch `main`. This is the GitHub secret `VERCEL_DEPLOY_HOOK_URL`.

## 5. GitHub Actions
Repository → *Settings → Secrets and variables → Actions*:

| Type | Name | Value |
|---|---|---|
| Secret | `HF_TOKEN` | Hugging Face write token |
| Secret | `VERCEL_DEPLOY_HOOK_URL` | Vercel deploy hook |
| Variable | `HF_SPACE` | `<hf-user>/siarhub-api` |
| Variable | `API_URL` | `https://<hf-user>-siarhub-api.hf.space` |
| Variable | `FRONTEND_URL` | `https://<project>.vercel.app` |

Pushing to `main` (or *Actions → CI/CD → Run workflow*) runs the tests, publishes `backend/` to the Space, triggers Vercel, waits for `/api/health` and smoke-tests the site.

## 6. Demo data
With `backend/.env` pointing at Atlas (`DB_NAME=siarhub`):
```bash
cd backend
npm run migrate && npm run seed
```
Demo accounts: `admin@siarhub.com / Admin@12345`, `moderator@siarhub.com / Moder@12345`, `user@siarhub.com / User@12345`.

## 7. Before the defense
* Open the site (or `/api/health`) a minute early in case the Space was asleep.
* Log in with all three demo accounts on the live URL.
