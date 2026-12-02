# Doc System API + realtime collaboration (Express + Hocuspocus WebSocket on one port)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=5028

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
COPY scripts ./scripts
COPY supabase ./supabase

USER node
EXPOSE 5028
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/v1/health || exit 1
CMD ["node", "src/server.js"]
