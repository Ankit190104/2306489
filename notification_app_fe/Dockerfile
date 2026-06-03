# --- Build Stage ---
FROM node:18-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# --- Production Stage ---
FROM nginx:alpine

# Copy custom nginx configuration to listen on port 3000 as mandated
COPY --from=build /app/build /usr/share/nginx/html

# Expose UI port
EXPOSE 3000

# Overwrite default nginx config to run on port 3000 instead of 80
RUN echo 'server { listen 3000; location / { root /usr/share/nginx/html; index index.html index.htm; try_files $uri $uri/ /index.html; } }' > /etc/nginx/conf.d/default.conf

CMD ["nginx", "-g", "daemon off;"]
