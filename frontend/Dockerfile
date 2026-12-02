# Build the React app, then serve it with nginx. nginx also proxies /api and /collab
# (WebSocket) to the backend container, so everything runs on one domain.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Leave empty to use same-domain /api/v1 (recommended with the bundled nginx proxy).
ARG VITE_API_BASE_URL=
ARG VITE_COLLAB_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_COLLAB_URL=$VITE_COLLAB_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV BACKEND_URL=http://backend:5000
EXPOSE 3028
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
