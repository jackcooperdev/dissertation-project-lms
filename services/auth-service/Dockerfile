# ---------- Build stage ----------
FROM node:20-alpine AS build
WORKDIR /app

ENV NODE_ENV=development

COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --prod=false

COPY . .
RUN pnpm build

# ---------- Runtime stage ----------
FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --prod

COPY --from=build /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/api/server.js"]
