FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN mkdir -p uploads/temp uploads/files
EXPOSE 5000
CMD ["npm", "start"]
