FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54

WORKDIR /app
COPY --chown=node:node package.json server.mjs diary.mjs garmin.mjs ./
COPY --chown=node:node public/ ./public/
RUN mkdir -p /data && chown node:node /data

ENV NODE_ENV=production SPORTLAB_MODE=nas SPORTLAB_DB=/data/sportlab.sqlite PORT=3000
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
