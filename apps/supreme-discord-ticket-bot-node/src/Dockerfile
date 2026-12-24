FROM node:22.22.3 as builder
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . ./

FROM node:22.22.3-alpine
WORKDIR /app
COPY --from=builder /app .
CMD ["node", "main.js"]