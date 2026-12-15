FROM node:24-alpine AS build
WORKDIR /app
COPY scripts scripts
COPY src src
COPY public public
COPY package.json ./
RUN node --experimental-strip-types scripts/build.ts

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
