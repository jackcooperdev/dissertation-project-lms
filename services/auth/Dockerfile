# Step 1: Base image
FROM node:20-alpine AS base

WORKDIR /app
RUN curl -fsS https://dotenvx.sh | sh
# Step 2: Copy workspace files (only what's needed)
COPY ../../pnpm-workspace.yaml ./
COPY ../../package.json ./
COPY ../../pnpm-lock.yaml ./
COPY ../../packages ./packages
COPY ./ ./services/auth

# Step 3: Install dependencies for only this workspace
RUN npm install -g pnpm
RUN pnpm install --filter auth...
RUN dotenvx ext prebuild
# Step 4: Start service
WORKDIR /app/services/auth
CMD ["dotenvx", "run", "--", "pnpm", "start"]
