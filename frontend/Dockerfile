# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

ARG API_URL
ENV NG_APP_API_URL=$API_URL

RUN npm install -g @angular/cli
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
RUN ng build --configuration production

# Stage 2: Serve
FROM nginx:alpine
COPY --from=builder /app/dist/frontend-angular/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
