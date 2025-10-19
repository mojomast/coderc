FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy Prisma schema first for better caching
COPY prisma ./prisma

# Generate Prisma Client
RUN npx prisma generate

# Copy application code
COPY . .

# Create logs directory
RUN mkdir -p logs

EXPOSE 3001

# Development command (can be overridden in docker-compose)
CMD ["npm", "run", "dev"]
