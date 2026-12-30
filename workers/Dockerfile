FROM node:20-alpine

WORKDIR /app

# Install production dependencies only
COPY package.json ./
RUN npm install --omit=dev

# Copy application source
COPY src ./src

# Run as non-root user
USER node

ENV NODE_ENV=production
EXPOSE 4100

CMD ["node", "src/index.js"]
