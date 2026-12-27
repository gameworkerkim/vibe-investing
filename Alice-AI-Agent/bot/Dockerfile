# Base image already present locally: node:24-bookworm-slim (no pull needed offline)
FROM node:24-bookworm-slim

WORKDIR /app
COPY package.json tsconfig.json schema.sql ./
COPY src ./src
COPY public ./public
COPY roles ./roles

# Every switch defaults to closed: mock provider, bot off, no live socket,
# no Slack posting, no live provider. compose.yaml turns them on per bot.
ENV HOST=0.0.0.0
ENV DATA_DIR=/data
ENV BOT_ENABLED=false
ENV PROVIDER_MOCK=true
ENV ALLOW_LIVE_PROVIDER=false
ENV SOCKET_MODE=true
ENV SOCKET_TRANSPORT=ws
ENV ALLOW_LIVE_SOCKET=false
ENV SLACK_POST=false
ENV ALLOW_LIVE_KEY_CHECK=false
ENV ALLOW_LOCAL_MODEL_SUBSTITUTE=false

RUN mkdir -p /data /internal && chown -R node:node /app /data /internal
USER node
VOLUME ["/data"]
CMD ["node", "--experimental-strip-types", "src/server.ts"]
