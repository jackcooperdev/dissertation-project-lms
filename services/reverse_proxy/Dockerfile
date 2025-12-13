# -------- Base builder stage --------
FROM node:20 AS builder
WORKDIR /app

# Copy workspace metadata
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./

# Copy all workspace sources
COPY packages ./packages
COPY services ./services

RUN corepack enable

# Install ALL workspace dependencies (required for shared packages)
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --prod

# -------- Runtime image --------
FROM node:20 AS runner
WORKDIR /app

# Copy the built workspace + deps
COPY --from=builder /app/services ./
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/node_modules ./node_modules

# Default workdir is this service
WORKDIR /app/reverse_proxy

# Run the service
CMD ["node", "server.js"]
