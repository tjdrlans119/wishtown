FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV EXPO_PUBLIC_DEMO_PRESENCE=1
RUN npx expo export --platform web --output-dir /app/web-build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080 \
    WISHLOCK_BIND_HOST=0.0.0.0 \
    WISHLOCK_COMMUNITY_FILE=/data/community.json
COPY --from=build /app/web-build ./web
COPY scripts ./scripts
COPY src/cities.json src/initialCities.json src/wishLooks.json ./src/
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 8080
CMD ["node", "scripts/serve-demo.cjs", "web"]
