# SiarHub — Moderated Car Marketplace

[![CI/CD](https://github.com/annass-dot/final-project/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/annass-dot/final-project/actions/workflows/ci-cd.yml)

SiarHub is a full-stack, multi-user marketplace where people list new and used cars for sale in Egypt. Every listing goes through a **moderation workflow** before it is published. Buyers talk to sellers in **real-time chat**, rate them with **reviews**, and **report** suspicious listings. Staff get an **analytics dashboard** and an **audit trail**.

| | URL |
|---|---|
| 🌐 Live web app | **https://siarhub.vercel.app** |
| ⚙️ Live API | **https://final-project-production-296b4e95.up.railway.app/api/v1** |
| ❤️ Health check | https://final-project-production-296b4e95.up.railway.app/api/health |
| 📘 API docs (Swagger UI) | https://final-project-production-296b4e95.up.railway.app/api/v1/docs |

> The API runs on Railway (free trial: 30 days or $5 of usage). Open the health URL before a demo to confirm it is up.

---

## Demo credentials

| Role | Email | Password | Can do |
|---|---|---|---|
| **Admin** | `admin@siarhub.com` | `Admin@12345` | Everything a moderator can do, plus manage users and roles, suspend accounts, view the audit log, and e-mail the platform report |
| **Moderator (staff)** | `moderator@siarhub.com` | `Moder@12345` | Approve/reject listings, handle reports, view analytics |
| **User** | `user@siarhub.com` | `User@12345` | List cars (pending review), chat with sellers, save cars, review sellers, report listings |
| **User 2** | `salma.nabil10@example.com` | `Password123` | Second buyer/seller. Every demo listing belongs to User or User 2, and the two are already chatting |

These accounts are created by `npm run seed` together with 20 realistic listings (each with a photo), conversations, reviews and reports.

---

## Feature overview

| Area | What is implemented |
|---|---|
| **Frontend** | Angular 22 standalone components, signals for state, lazy-loaded routes, `authGuard` + `roleGuard` route guards, HTTP interceptors (token refresh, global errors), reusable components (`app-chart`, `app-pagination`, `app-status-badge`, `app-notification-bell`, `app-toasts`) |
| **Dashboard** | Chart.js analytics (6-month trend, status, brands, price by category, cities), KPIs from MongoDB aggregation pipelines, server-side pagination and multi-criteria filters, real-time (debounced) filtering and form validation |
| **Responsive & accessible** | Layouts for 1440 / 768 / 375 px (sidebar collapses to an icon rail, then a bottom nav bar), skip link, visible focus rings, ARIA live regions, screen-reader data tables behind charts, AA colour contrast, `prefers-reduced-motion` |
| **API** | Express 5 REST API, versioned `/api/v1`, OpenAPI 3 spec + Swagger UI, consistent `{status,message,data}` envelope, centralized error handler (400/401/403/404/409/413/422/429/500), `express-validator` validation |
| **Auth & RBAC** | bcrypt (cost 12), 15-minute JWT access token kept in memory, rotating refresh token in an HTTP-only cookie with **reuse detection** (family revocation), 3 roles enforced by backend middleware *and* resource-ownership checks, account suspension |
| **Advanced workflows** | ① **WebSockets** (Socket.IO): live chat, typing indicators, live notifications. ② **Background jobs**: in-process queue with retries + cron scheduler (daily platform report e-mail, weekly stale-listing reminders, welcome e-mails). ③ **Cloud file uploads** to Cloudinary (CDN, auto-resize). ④ Moderation workflow with e-mail + in-app notifications and an audit log |
| **Database** | MongoDB Atlas, **9 collections** with 1-to-many and many-to-many relations, schema validation, compound/text/TTL indexes, versioned **migrations**, deterministic **seed** script, cascading deletes |
| **Security** | Helmet headers, strict CORS whitelist, global + auth rate limiting, NoSQL-injection-safe query builder (field/operator whitelist, regex escaping), XSS sanitisation, upload type/size limits, secrets only in env vars, secret scan in CI |
| **Testing** | **53 automated tests**: 34 backend API integration tests (Jest + Supertest + in-memory MongoDB) and 19 frontend tests (Vitest: services, guards, interceptor, components, forms) |
| **DevOps** | GitHub Actions: test → build → audit → secret scan → deploy (Railway builds the Docker image after CI passes + Vercel deploy hook) → live health smoke test. HTTPS on both hosts, `/api/health` readiness probe |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client
    B[Browser<br/>Angular 22 SPA]
  end
  subgraph Vercel["Vercel (HTTPS, CDN)"]
    S[Static SPA build]
    R[/api/* rewrite proxy/]
  end
  subgraph HF["Railway · Docker (HTTPS)"]
    A[Express 5 REST API<br/>/api/v1]
    W[Socket.IO server]
    Q[Job queue + cron scheduler]
  end
  DB[(MongoDB Atlas)]
  C[(Cloudinary CDN)]
  M[SMTP provider]

  B -- HTML/JS --> S
  B -- REST + refresh cookie --> R --> A
  B <-- WebSocket (JWT handshake) --> W
  A --> DB
  W --> DB
  Q --> DB
  A -- image upload --> C
  B -- images --> C
  Q -- e-mails --> M
  GH[GitHub Actions] -- CI gate --> HF
  GH -- deploy hooks --> Vercel
```

**Request flow.** The SPA calls `/api/v1/...` on its own origin, and Vercel rewrites the call to the API container. Because of this, the refresh-token cookie is first-party (`SameSite=Lax`, `HttpOnly`, `Secure`). The short-lived access token is sent as a `Bearer` header. Socket.IO connects straight to the API container and authenticates with the access token during the handshake.

More detail: [docs/technical-report.md](docs/technical-report.md) · ERD: [docs/ERD.md](docs/ERD.md) · Requirements: [docs/SRS.md](docs/SRS.md) · Wireframes: [docs/wireframes.md](docs/wireframes.md)

### Repository layout

```
backend/                Express API
  app.js                 express app (middleware, routes) – imported by tests
  server.js              HTTP + Socket.IO + DB + cron bootstrap
  controllers/ routes/   REST resources
  middleware/            auth, RBAC, validation, sanitisation, rate limits, errors, uploads
  models/                9 Mongoose schemas
  services/              storage (Cloudinary), mailer, notifications, stats, audit
  jobs/                  background queue, handlers, cron scheduler
  sockets/               Socket.IO real-time layer
  migrations/ scripts/   versioned migrations, seed, in-memory dev server
  docs/openapi.yaml      API contract (served at /api/v1/docs)
  tests/                 Jest + Supertest integration tests
frontend/               Angular SPA
  src/app/core           models, services, guards, interceptors
  src/app/shared         reusable UI components
  src/app/features       pages (cars, auth, dashboards, messages…)
  src/app/layout         header, sidebar, layouts
docs/                   SRS, ERD, wireframes, technical report, deployment guide
.github/workflows/      CI/CD pipeline
backend/Dockerfile      API container image (Railway / any container host)
render.yaml             alternative Render blueprint
frontend/vercel.json    Vercel config (SPA + API rewrite + security headers)
```

---

## Running locally

Requirements: Node.js 20+ and npm 10+.

```bash
# 1. API
cd backend
cp .env.example .env          # fill in MONGO_URI and JWT_SECRET
npm install
npm run migrate               # create indexes / apply migrations
npm run seed                  # demo data + the 3 demo accounts
npm run dev                   # http://localhost:5000  (docs: /api/v1/docs)

# 2. Web app (second terminal)
cd frontend
npm install
npm start                     # http://localhost:4200
```

**No database at hand?** `npm run dev:memory` (in `backend/`) starts the API on a throw-away in-memory MongoDB that has already been migrated and seeded.

### Tests

```bash
cd backend  && npm test            # 34 API integration tests (in-memory MongoDB)
cd frontend && npm test            # 19 unit/component tests (Vitest)
```

---

## Deployment

The step-by-step guide is in [docs/deployment.md](docs/deployment.md). In short:

1. **MongoDB Atlas**: create a free M0 cluster and a DB user, allow `0.0.0.0/0`, and copy the connection string.
2. **Cloudinary**: copy the `CLOUDINARY_URL`.
3. **Railway**: *New Project → Deploy from GitHub repo* → set **Root Directory** to `backend` (it builds `backend/Dockerfile`), add the env vars in the *Variables* tab (Raw Editor), enable **Wait for CI**, and **Generate Domain** on port `7860`.
4. **Vercel**: import the repo with root directory `frontend`. Set the API host in `frontend/vercel.json` and `frontend/src/environments/environment.ts` to your Railway URL. Create a **Deploy Hook** for `main`.
5. **GitHub → Settings → Secrets and variables → Actions**:
   - secret `VERCEL_DEPLOY_HOOK_URL`
   - variables `API_URL` (Railway URL), `FRONTEND_URL` (Vercel URL)
6. Push to `main`. The pipeline tests, deploys and smoke-tests the live site.

---

## Team & workflow

| Member | Student ID | Main areas |
|---|---|---|
| **Anas Ibrahem** (team leader) | 692400562 | Planning and requirements, back-end architecture, auth & RBAC, security, deployment and CI/CD |
| **Anas Ahmed** | 692400278 | Database design (ERD, schemas, indexes, migrations, seed), car listings API, moderation, reports and reviews |
| **Amr Ahmed** | 692400156 | Angular setup and routing, public pages, login/register, sell-a-car form, responsive design |
| **Mohamed Ahmed** | 692400198 | User and admin dashboards, Chart.js analytics, statistics API, admin pages, notifications |
| **Zeyad Mohamed** | 692400575 | Real-time chat (Socket.IO), background jobs and e-mails, Cloudinary uploads, tests, API docs |

Work happens on feature branches (`feature/<topic>`) and is merged to `main` through reviewed pull requests. See [CONTRIBUTING.md](CONTRIBUTING.md).
