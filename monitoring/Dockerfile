FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY exporter.js ./

EXPOSE 8080

CMD ["node", "exporter.js"]