FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy application code
COPY . .

EXPOSE 3000

# Development command (can be overridden in docker-compose)
CMD ["npm", "run", "dev"]
