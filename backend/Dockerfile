# SiarHub API container image.
# Deployed on Railway; works on any container host
# (Render, Fly.io, Azure, a VPS...).
FROM node:22-slim

WORKDIR /app

# install production dependencies first so this layer is cached between deploys
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# the platform routes HTTPS traffic to this port (Railway: set PORT=7860)
ENV NODE_ENV=production \
    PORT=7860
EXPOSE 7860

# run as the non-root "node" user that ships with the official image
USER node

# apply pending database migrations, then start the API
CMD ["sh", "-c", "node scripts/migrate.js up && node server.js"]
