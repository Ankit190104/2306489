# Base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package configurations
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application source
COPY . .

# Expose backend port
EXPOSE 5000

# Execute server
CMD ["npm", "start"]
