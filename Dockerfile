# VanBlog v1.0 All-in-One Production Image
# Supports embedded SQLite (zero external DB) and MongoDB seamlessly.
# Native built-in comments, MCP Server, AI Polish, Theme & Plugin systems included.

FROM --platform=$BUILDPLATFORM node:22-alpine AS ADMIN_BUILDER
ENV NODE_OPTIONS='--max_old_space_size=4096'
WORKDIR /app
COPY ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
COPY ./packages/admin ./packages/admin
COPY ./docs/public/assets/themes ./docs/public/assets/themes
RUN corepack enable && corepack prepare pnpm@10.22.0 --activate
RUN pnpm config set network-timeout 600000 -g \
  && pnpm config set fetch-retries 20 -g \
  && pnpm config set fetch-timeout 600000 -g
RUN pnpm install --filter @vanblog/admin --frozen-lockfile
RUN pnpm --filter @vanblog/admin build

FROM node:22-alpine AS SERVER_BUILDER
ENV NODE_OPTIONS=--max_old_space_size=4096
ENV SHARP_IGNORE_GLOBAL_LIBVIPS=1
WORKDIR /app
RUN apk add --no-cache python3 make g++ libc6-compat
COPY ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml ./tsconfig.base.json ./
COPY ./packages/server ./packages/server
COPY ./packages/cli ./packages/cli
RUN corepack enable && corepack prepare pnpm@10.22.0 --activate
RUN pnpm config set network-timeout 600000 -g \
  && pnpm config set fetch-retries 20 -g \
  && pnpm config set fetch-timeout 600000 -g
RUN pnpm install --filter @vanblog/server --filter vanblog-cli --frozen-lockfile
RUN pnpm --filter @vanblog/server build
RUN pnpm --filter @vanblog/server deploy --prod --legacy /app/server-prod \
  && pnpm --filter vanblog-cli deploy --prod --legacy /app/cli-prod \
  && rm -rf /app/server-prod/src /app/server-prod/test /app/server-prod/dist/*.tsbuildinfo

# Front-end: Node 22 Alpine + sharp 0.33.x prebuilt musl binaries
FROM node:22-alpine AS WEBSITE_BUILDER
WORKDIR /app
ENV SHARP_IGNORE_GLOBAL_LIBVIPS=1
RUN apk add --no-cache python3 make g++ libc6-compat vips-dev fftw-dev
COPY ./package.json ./
COPY ./pnpm-lock.yaml ./
COPY ./pnpm-workspace.yaml ./
COPY ./tsconfig.base.json ./
COPY ./packages/website ./packages/website
ENV isBuild=t
ENV VAN_BLOG_ALLOW_DOMAINS="pic.mereith.com"
ARG VAN_BLOG_BUILD_SERVER
ENV VAN_BLOG_SERVER_URL=${VAN_BLOG_BUILD_SERVER}
ARG VAN_BLOG_VERSIONS
ENV VAN_BLOG_VERSION=${VAN_BLOG_VERSIONS}
ENV VAN_BLOG_BASE_VERSION=${VAN_BLOG_VERSIONS}
ENV VAN_BLOG_OTA_ABI=1
RUN corepack enable && corepack prepare pnpm@10.22.0 --activate
RUN pnpm config set network-timeout 600000 -g \
  && pnpm config set fetch-retries 20 -g \
  && pnpm config set fetch-timeout 600000 -g
RUN pnpm install --filter @vanblog/theme-default --frozen-lockfile
RUN pnpm build:website

# Optional split deployment. Share only the network namespace, never expose ISR.
FROM node:22-alpine AS split-server
RUN apk add --no-cache libc6-compat tzdata && mkdir -p /app/static /app/codeRunner /app/data
WORKDIR /app/server
COPY --from=SERVER_BUILDER /app/server-prod/node_modules ./node_modules
COPY --from=SERVER_BUILDER /app/packages/server/dist/ ./
COPY --from=SERVER_BUILDER /app/packages/server/package.json ./package.json
ARG VAN_BLOG_VERSIONS
ENV NODE_ENV=production VAN_BLOG_VERSION=$VAN_BLOG_VERSIONS VANBLOG_DISABLE_WEBSITE=true VANBLOG_ENABLE_ISR=true VAN_BLOG_DISABLE_OTA=true VAN_BLOG_SERVER_HOST=127.0.0.1
CMD ["node", "main.js"]

FROM node:22-alpine AS split-website
WORKDIR /app/website
COPY --from=WEBSITE_BUILDER /app/packages/website/.next/standalone/ ./
COPY --from=WEBSITE_BUILDER /app/packages/website/public ./packages/website/public
COPY --from=WEBSITE_BUILDER /app/packages/website/.next/static ./packages/website/.next/static
ENV NODE_ENV=production PORT=3001 VAN_BLOG_SERVER_URL=http://127.0.0.1:3000
CMD ["sh", "-c", "HOSTNAME=127.0.0.1 exec node packages/website/server.js"]

FROM alpine:3.22 AS split-admin
RUN apk add --no-cache caddy tzdata
WORKDIR /app
COPY --from=ADMIN_BUILDER /app/packages/admin/dist/ ./runtime/admin/
COPY caddyTemplate.json /app/caddyTemplate.json
ENV EMAIL=vanblog@mereith.com
CMD ["sh", "-c", "sed s/VAN_BLOG_EMAIL/$EMAIL/g /app/caddyTemplate.json >/app/caddy.json && exec caddy run --config /app/caddy.json"]

# Slim Production Runner
FROM node:22-alpine AS RUNNER
WORKDIR /app
RUN apk add --no-cache tzdata caddy nss-tools libwebp-tools libavif-apps libc6-compat \
  && cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
  && echo "Asia/Shanghai" > /etc/timezone \
  && apk del tzdata \
  && mkdir -p /app/data /app/static /app/codeRunner /app/runtime /var/log

# CLI tools (resetHttps + MongoDB->SQLite migrator)
WORKDIR /app/cli
COPY --from=SERVER_BUILDER /app/cli-prod/ ./

# NestJS Server (production dependencies + compiled JS only)
WORKDIR /app/server
COPY --from=SERVER_BUILDER /app/server-prod/node_modules ./node_modules
COPY --from=SERVER_BUILDER /app/packages/server/dist/ ./
COPY --from=SERVER_BUILDER /app/packages/server/package.json ./package.json

# Next.js 14 standalone Website
WORKDIR /app/website
COPY --from=WEBSITE_BUILDER /app/packages/website/.next/standalone/ ./
COPY --from=WEBSITE_BUILDER /app/packages/website/next.config.js ./packages/website/next.config.js
COPY --from=WEBSITE_BUILDER /app/packages/website/public ./packages/website/public
COPY --from=WEBSITE_BUILDER /app/packages/website/package.json ./packages/website/package.json
COPY --from=WEBSITE_BUILDER /app/packages/website/.next/static ./packages/website/.next/static

# Admin SPA static bundle
WORKDIR /app/admin
COPY --from=ADMIN_BUILDER /app/packages/admin/dist/ ./
RUN ln -sfn /app/admin /app/runtime/admin

# Gateway & Entrypoint
WORKDIR /app
COPY caddyTemplate.json /app/caddyTemplate.json
COPY ./scripts/ota-supervisor.js ./
COPY ./scripts/ota-deps-hash.js ./
COPY ./scripts/start.js ./
COPY ./entrypoint.sh ./
RUN node -e "const crypto=require('node:crypto'),fs=require('node:fs');const s=(p)=>{const d=(JSON.parse(fs.readFileSync(p,'utf8')).dependencies||{});const o={};Object.keys(d).sort().forEach(k=>o[k]=d[k]);return o;};const h=crypto.createHash('sha256').update(JSON.stringify({server:s('/app/server/package.json'),website:s('/app/website/packages/website/package.json')})).digest('hex').slice(0,16);fs.writeFileSync('/app/ota-deps.hash',h+'\n');"

ENV NODE_ENV=production
ENV VAN_BLOG_SERVER_URL="http://127.0.0.1:3000"
ENV VAN_BLOG_ALLOW_DOMAINS="pic.mereith.com"
ENV VAN_BLOG_SQLITE_PATH="/app/data/vanblog.db"
ENV EMAIL="vanblog@mereith.com"
ENV VAN_BLOG_WALINE_DB="waline"
ENV PORT=3001
ENV HOSTNAME="0.0.0.0"
ARG VAN_BLOG_VERSIONS
ENV VAN_BLOG_VERSION=${VAN_BLOG_VERSIONS}
ENV VAN_BLOG_BASE_VERSION=${VAN_BLOG_VERSIONS}
ENV VAN_BLOG_OTA_ABI=1

VOLUME /app/data
VOLUME /app/static
VOLUME /var/log
VOLUME /root/.config/caddy
VOLUME /root/.local/share/caddy

EXPOSE 80 443
ENTRYPOINT ["sh", "entrypoint.sh"]
