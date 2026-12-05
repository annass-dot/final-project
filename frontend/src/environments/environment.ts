/**
 * Production configuration (used by `ng build`).
 * The SPA calls the API through the same origin (`/api/v1`): vercel.json rewrites
 * /api/* to the Railway backend, so the refresh-token cookie stays first-party.
 * Socket.IO connects directly to the backend because rewrites cannot proxy WebSockets.
 */
export const environment = {
  production: true,
  apiUrl: '/api/v1',
  assetsUrl: '/api/v1/uploads',
  socketUrl: 'https://final-project-production-296b4e95.up.railway.app',
};
