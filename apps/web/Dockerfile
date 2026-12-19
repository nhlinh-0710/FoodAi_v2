FROM node:24-alpine AS build
WORKDIR /web
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
FROM nginx:1.29-alpine
RUN apk upgrade --no-cache
RUN sed -i -e '/^user /d' -e 's|^pid .*;|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf && chown -R nginx:nginx /var/cache/nginx
USER nginx
EXPOSE 8080
COPY --from=build /web/dist/ /usr/share/nginx/html/
HEALTHCHECK --interval=6s --timeout=4s CMD wget -Y off -q -O /dev/null http://127.0.0.1:8080/api/health || exit 1
