FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPPORT_EMAIL
ARG VITE_CHILD_SAFETY_EMAIL
ARG VITE_APPLE_LOGIN=false
ARG VITE_GOOGLE_LOGIN=false
RUN npm run build

FROM nginx:stable-alpine
COPY deploy/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
