FROM node:26-alpine

WORKDIR /app
COPY backend/package*.json ./
RUN npm install --omit=dev

COPY backend/src ./src
COPY frontend ./frontend

EXPOSE 8080
CMD ["node", "src/index.js"]
