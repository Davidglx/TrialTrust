FROM node:24-alpine AS dependencies
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS development
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--port", "5173"]

FROM dependencies AS build
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine AS production
COPY nginx.conf /etc/nginx/trialtrust.conf.template
RUN printf 'include /tmp/trialtrust.conf;\n' > /etc/nginx/conf.d/default.conf
COPY --chmod=755 nginx-entrypoint.sh /docker-entrypoint.d/25-trialtrust-config.sh
COPY --from=build /workspace/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
