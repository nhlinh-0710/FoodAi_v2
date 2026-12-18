FROM node:24-alpine AS build
WORKDIR /web
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
FROM nginx:1.29-alpine
COPY --from=build /web/dist/ /usr/share/nginx/html/
HEALTHCHECK --interval=6s --timeout=4s CMD wget -Y off -q -O /dev/null http://127.0.0.1/api/health || exit 1
