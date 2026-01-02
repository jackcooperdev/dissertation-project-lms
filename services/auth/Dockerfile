# Step 1: Base image
FROM node:20-alpine

WORKDIR /app

# pnpm
RUN corepack enable

COPY . .

RUN pnpm install --filter auth...

WORKDIR /app/services/auth

# dotenvx decrypts at runtime


WORKDIR /app/services/auth
CMD ["pnpm", "start"]
