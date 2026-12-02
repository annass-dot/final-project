# SiarHub — Web app (Angular 22)

See the [root README](../README.md) for the full project overview, demo credentials and deployment.

```bash
npm install
npm start          # dev server on http://localhost:4200 (talks to http://localhost:5000)
npm test           # Vitest unit/component tests
npm run build      # production build → dist/car-selling/browser
```

| Folder | Content |
|---|---|
| `src/app/core` | models, services (auth, socket, chat, notifications…), guards, interceptors |
| `src/app/shared` | reusable components: chart, pagination, status badge, notification bell, toasts |
| `src/app/features` | lazy-loaded pages: home, cars, auth, dashboards, messages, profile |
| `src/app/layout` | header, sidebar, public & dashboard layouts |
| `src/environments` | `environment.ts` (production) / `environment.development.ts` (`ng serve`) |
