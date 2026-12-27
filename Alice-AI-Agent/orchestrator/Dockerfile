# Build context is Alice-AI-Agent/ (see bot/compose.yaml): the orchestrator reuses
# the bot's audited Slack ingress, secret store and database helpers.
FROM node:24-bookworm-slim

WORKDIR /app
COPY bot/package.json bot/tsconfig.json bot/schema.sql ./bot/
COPY bot/src ./bot/src
COPY orchestrator/package.json orchestrator/tsconfig.json orchestrator/schema.sql ./orchestrator/
COPY orchestrator/src ./orchestrator/src
COPY orchestrator/public ./orchestrator/public

ENV HOST=0.0.0.0
ENV PORT=8816
ENV DATA_DIR=/data
ENV ORCH_MOCK=true
ENV ALLOW_LIVE_SOCKET=false
ENV SLACK_POST=false

RUN mkdir -p /data /internal/claude /internal/grok /internal/gateway /internal/router && chown -R node:node /app /data
USER node
VOLUME ["/data"]
WORKDIR /app/orchestrator
CMD ["node", "--experimental-strip-types", "src/server.ts"]
