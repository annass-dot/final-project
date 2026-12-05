# SiarHub API container image.
# Used by Hugging Face Spaces (Docker SDK), and works on any container host
# (Render, Railway, Fly.io, Azure, a VPS...).
FROM node:22-slim

WORKDIR /app

# install production dependencies first so this layer is cached between deploys
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Hugging Face Spaces routes HTTPS traffic to port 7860
ENV NODE_ENV=production \
    PORT=7860
EXPOSE 7860

# the official node image ships a non-root "node" user (uid 1000), as Spaces requires
USER node

# apply pending database migrations, then start the API
CMD ["sh", "-c", "node scripts/migrate.js up && node server.js"]
