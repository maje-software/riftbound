# RIFTBOUND relay server image (deployed to Fly.io, see fly.toml and DEPLOY.md).
FROM node:22-alpine
WORKDIR /app
COPY server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server/relay.js ./
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
USER node
CMD ["node", "relay.js"]
