# Deployment guide (Atlas + Render + Vercel + GitHub Actions)

The whole setup takes about 30 minutes and uses only free tiers.

## 1. MongoDB Atlas (managed database)
1. https://cloud.mongodb.com → create a free **M0** cluster.
2. *Database Access* → add a user with a strong password.
3. *Network Access* → add `0.0.0.0/0` (Render's outbound IPs are dynamic).
4. *Connect → Drivers* → copy the `mongodb+srv://…` string. This is `MONGO_URI`.

## 2. Cloudinary (image storage)
1. https://console.cloudinary.com → *Settings → API Keys*.
2. Copy the **API environment variable** (`cloudinary://<key>:<secret>@<cloud>`). This is `CLOUDINARY_URL`.

## 3. SMTP (e-mails, optional but recommended)
Any provider works, for example Brevo (free, 300 mails/day) at *SMTP & API → SMTP*. Set `SMTP_HOST`, `SMTP_PORT=587`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM`. Without SMTP the jobs still run and log the e-mails instead of sending them.

## 4. Render (API)
1. https://dashboard.render.com → **New → Blueprint** → connect this GitHub repo. Render reads `render.yaml`.
2. Fill the variables marked `sync: false`: `MONGO_URI`, `FRONTEND_ORIGIN` (your Vercel URL, e.g. `https://siarhub.vercel.app`), `CLOUDINARY_URL`, and the SMTP settings.
3. After the first deploy, open `https://<service>.onrender.com/api/health`. It should return `"status":"ok"`.
4. Seed the production database once from your machine:
   ```bash
   cd backend
   # temporarily point .env at the Atlas production DB
   npm run migrate && npm run seed -- --force
   ```
5. *Settings → Deploy Hook* → copy the URL. This is the GitHub secret `RENDER_DEPLOY_HOOK_URL`.

## 5. Vercel (frontend)
1. Replace `siarhub-api.onrender.com` with your Render host in:
   * `frontend/vercel.json` (the `/api/:path*` rewrite)
   * `frontend/src/environments/environment.ts` (`socketUrl`)
2. https://vercel.com → **Add New Project** → import the repo → **Root Directory: `frontend`**. Build settings come from `vercel.json`.
3. *Settings → Git → Deploy Hooks* → create a hook for branch `main`. This is the GitHub secret `VERCEL_DEPLOY_HOOK_URL`.
   (`vercel.json` turns off Vercel's own auto-deploy on `main`, so production deploys only happen after CI passes.)

## 6. GitHub Actions (CI/CD)
Repository → *Settings → Secrets and variables → Actions*:

| Type | Name | Value |
|---|---|---|
| Secret | `RENDER_DEPLOY_HOOK_URL` | Render deploy hook |
| Secret | `VERCEL_DEPLOY_HOOK_URL` | Vercel deploy hook |
| Variable | `API_URL` | `https://<service>.onrender.com` |
| Variable | `FRONTEND_URL` | `https://<project>.vercel.app` |

Push to `main` and watch *Actions*: backend tests → frontend tests/build → secret scan → deploy → health check.

## 7. Before the defense
* Open `/api/health` about one minute early to wake the free Render instance.
* Check the three demo accounts can log in on the live site.
* Optionally add an uptime monitor (e.g. UptimeRobot, free) on `/api/health` every 5 minutes. It keeps the instance warm and gives you a status page.
