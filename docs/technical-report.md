# SiarHub — Final Technical Report

*Full-Stack Web Programming Capstone · Export this file to PDF for submission (e.g. VS Code "Markdown PDF" extension or `pandoc technical-report.md -o report.pdf`).*

**Team:** *Name 1, Name 2, Name 3* · **Repository:** https://github.com/annass-dot/final-project · **Live:** *https://siarhub.vercel.app*

---

## 1. Problem statement

Buying a used car online in Egypt usually means classified ads with no verification, no in-platform communication and a lot of scam listings. SiarHub is a **moderated** marketplace:

* every listing is reviewed before it goes public,
* buyers contact sellers through private real-time chat instead of exposing personal details,
* buyers rate sellers and report suspicious ads, which builds trust over time,
* staff monitor the platform through analytics, scheduled reports and an audit trail.

## 2. Architecture

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | Angular 22 (standalone components, signals, lazy routes) | Strong typing, built-in router and guards, DI-based services, first-class forms validation |
| Charts | Chart.js 4 | Small, accessible canvas charts with a wrapper component |
| API | Node.js 22, Express 5 | Express 5 forwards async errors to one error handler, so controllers need no try/catch |
| Real time | Socket.IO 4 | Rooms per user and per conversation, automatic reconnection, long-polling fallback |
| Database | MongoDB Atlas + Mongoose 8 | Document model fits listings with variable specs. Aggregation pipelines power the dashboard |
| Media | Cloudinary | CDN delivery, on-the-fly resizing. Container disks on PaaS hosts are ephemeral |
| Jobs | In-process queue + node-cron | Retries with exponential backoff. Fits a single-instance deployment and can be swapped for BullMQ/Redis behind the same `enqueue()` API |
| Hosting | Railway (API, Docker), Vercel (SPA), Atlas (DB) | No credit card needed, automatic HTTPS. The API ships as a Docker image, so it can move to any container host |
| CI/CD | GitHub Actions | Tests, build, audit and secret scan gate every deploy |

The architecture diagram is in the [README](../README.md#architecture). The backend follows a layered structure:

```
HTTP → helmet/cors/rate-limit/sanitize → router → authenticate → authorize(role) → validate
     → controller (business rules, ownership) → services (storage, notify, audit, stats) → Mongoose models
```

## 3. Data model

There are nine collections (User, Car, Report, Review, Conversation, Message, Notification, RefreshToken, AuditLog) with one-to-many relations (user → cars, conversation → messages) and many-to-many relations (user ↔ favourite cars, user ↔ conversations). The full ERD and index list are in [ERD.md](ERD.md).

**Trade-off: references vs. embedding.** Messages are a separate collection rather than embedded in conversations. They grow without bound and are paginated, and MongoDB's 16 MB document limit would eventually be hit. By contrast, `lastMessage` *is* denormalised into the conversation so the inbox renders with one query.

**Integrity without foreign keys.** MongoDB has no FK constraints, so the API validates every reference, enforces uniqueness through compound unique indexes, and performs cascading deletes in the controllers.

**Migrations.** `scripts/migrate.js` applies versioned files in `migrations/` and records them in a `migrations` collection, with `up`/`down`/`status` commands. Example: migration 001 dropped an obsolete unique index on `cars.title` that wrongly stopped two sellers from listing the same model.

## 4. Security design

| Threat (OWASP 2021) | Mitigation |
|---|---|
| A01 Broken access control | `authorize(...roles)` middleware on every staff route, plus ownership checks in controllers. Role is never read from the request body. Tests cover 403 cases for each role. |
| A02 Cryptographic failures | bcrypt cost 12. HTTPS everywhere (HSTS on Vercel). Refresh tokens stored as SHA-256 hashes. JWT secret ≥ 32 chars enforced at boot. |
| A03 Injection | Query-string filters go through a whitelist builder (allowed fields and operators only, values cast to type, regex escaped). Body keys starting with `$` or containing `.` are dropped. `express-validator` checks every input. |
| A03 XSS | All string inputs are stripped of HTML (`xss` library). Angular escapes interpolation by default. Helmet adds CSP/nosniff headers. |
| A04 Insecure design | Moderation before publication, one report/review per user per listing, reviews only after contact. |
| A05 Misconfiguration | Helmet, strict CORS whitelist, `x-powered-by` disabled, 100 kB body limit, generic 500 messages in production. |
| A07 Auth failures | 20 auth requests / 15 min / IP. 15-minute access tokens. **Refresh-token rotation with reuse detection**: replaying an old token revokes the whole token family. Suspended accounts are blocked. |
| A08 Data integrity | CI secret scan. `npm audit` in the pipeline. Lock files committed. |
| A09 Logging | Audit log of all privileged actions. Server errors logged with route context. |

**Why the access token is kept in memory and the refresh token in a cookie.** A token in `localStorage` can be read by any injected script. The access token therefore lives only in a JavaScript variable, and the refresh token is `HttpOnly`, so scripts cannot read it. The SPA calls the API through a same-origin Vercel rewrite, so the cookie is first-party (`SameSite=Lax`), which also mitigates CSRF. On reload, an `APP_INITIALIZER` exchanges the cookie for a new access token before route guards run.

## 5. Advanced workflows

1. **Real-time chat & notifications (WebSockets).** The socket handshake is authenticated with the JWT. Each user joins `user:<id>` for notifications and `conversation:<id>` (after a membership check) for messages and typing indicators. Messages are persisted through REST, then broadcast. This keeps validation and rate limiting in one place and makes delivery testable.
2. **Background jobs.** `enqueue()` returns immediately: the admin "email report" endpoint answers **202 Accepted**. Jobs retry three times with exponential backoff. Cron runs the daily platform report (aggregated KPIs e-mailed to admins) and weekly stale-listing reminders. Welcome and moderation e-mails also go through the queue.
3. **Cloud media.** Multer keeps uploads in memory. The model is validated *before* upload, so invalid requests leave no orphan files. Images are streamed to Cloudinary with size/format optimisation. Replaced or deleted images are destroyed on Cloudinary.
4. **Moderation workflow & audit.** Pending → active/rejected (with reason) → sold. Each transition notifies the owner (socket + e-mail) and writes an audit entry.

## 6. Frontend engineering

* **Component architecture**: `core` (services, guards, interceptors, models), `shared` (chart, pagination, badge, bell, toasts), `features` (lazy-loaded pages), `layout`.
* **State**: Angular signals in services (`AuthService.currentUser`, `NotificationService.unread`) and components. Computed signals derive chart data so charts re-render only when the data changes.
* **Route guards**: `authGuard` and `roleGuard('moderator','admin')`; admin-only child routes for users and the audit log.
* **Interceptors**: the auth interceptor attaches the token, refreshes once on 401 and retries (one shared refresh request avoids the reuse-detection race). The error interceptor shows toasts for network, 403, 429 and 5xx errors.
* **Forms**: reactive forms with live validation messages, debounced live filters, a template-driven report form, and signal forms in places.
* **Responsive**: header collapses to a hamburger at ≤900 px. The dashboard sidebar becomes an icon rail (≤900 px) and then a bottom tab bar (≤600 px). Grids collapse from 4 → 2 → 1 columns. Verified at 375 px with no horizontal scroll.
* **Accessibility**: skip link, landmarks (`header`, `nav`, `main`), visible 3 px focus outlines, labelled icon buttons, `aria-live` for toasts, chat and result counts, `role="img"` charts with hidden data tables, keyboard-operable lightbox, colour contrast ≥ 4.5:1, reduced-motion support.

## 7. Testing strategy

| Suite | Tool | Count | Covers |
|---|---|---|---|
| API integration | Jest + Supertest + mongodb-memory-server | 34 | health/CORS/headers, signup/signin/hashing, refresh rotation & reuse detection, logout, suspension, RBAC for all 3 roles, moderation + notifications + audit, ownership, validation (422), upload filtering, pagination/filter/sort, NoSQL injection & ReDoS, XSS stripping, cascade delete, chat, reviews, reports, aggregated stats, background job (202) |
| Frontend unit/component | Vitest (Angular unit-test builder, jsdom) | 19 | AuthService (memory token, shared refresh, failure), guards, interceptor (bearer + refresh-and-retry), pagination, status badge, image util, login/register validation, role redirect, skip link, aria-live toasts |

Every test file starts its own in-memory MongoDB, so tests are isolated and never touch Atlas. CI runs both suites on every push and pull request.

## 8. Deployment & DevOps

`push → GitHub Actions: backend tests ‖ frontend tests + build ‖ secret scan → (main only) Railway rebuilds the Docker image once CI passes ("Wait for CI") + Vercel deploy hook → poll /api/health → smoke-test SPA and proxied API`.

The pipeline polls `/api/health` (which pings MongoDB and returns 503 when it is unreachable) before declaring a deploy successful. The container runs pending migrations at start-up, so schema changes ship with the code. Graceful shutdown on `SIGTERM` lets in-flight requests finish during redeploys.

## 9. Limitations & future work

* The in-process job queue and Socket.IO assume one API instance. Scaling out needs Redis (BullMQ and the Socket.IO Redis adapter).
* Railway's free trial is limited (30 days or $5 of usage); a long-term deployment needs a paid plan or another container host (the Dockerfile is portable).
* Planned features: saved searches with e-mail alerts, offer/negotiation flow, payment escrow integration, i18n (Arabic RTL), E2E tests with Playwright.

## 10. Individual contributions

| Member | Responsibilities | Key PRs |
|---|---|---|
| *Name 1* | | |
| *Name 2* | | |
| *Name 3* | | |
