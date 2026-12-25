FROM node:22.22.3-alpine
WORKDIR /app
COPY . ./
ENV NODE_ENV=production
VOLUME ["/root/.sg-agent"]
CMD ["node", "main.js"]
