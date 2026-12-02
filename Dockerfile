# Build and run the app with nothing installed except Docker.
FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# The database lives in /data so it survives a restart when a volume is mounted.
ENV NODE_ENV=production \
    DATABASE_PATH=/data/payments.db
VOLUME /data
EXPOSE 3000

CMD ["npm", "start"]
