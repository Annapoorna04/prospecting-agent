# Use Node.js 20.x as the base image
FROM node:20 AS build

# Set the working directory inside the container
WORKDIR /app

# Step 1: Update npm to latest
RUN npm install -g npm@latest

# Step 2: Install Angular CLI 17
RUN npm install -g @angular/cli@17

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Copy @mobiscroll directory (required for local file dependency)
COPY @mobiscroll ./@mobiscroll

# Install dependencies
RUN npm install --force

# Copy the rest of the application code
COPY . .

# Build the Angular app
RUN npm run build-dev

# Stage 2: Serve the Angular app using NGINX
FROM nginx:alpine

# Copy the built Angular app from the previous stage to NGINX's html directory
COPY --from=build /app/dist/hiperbrains-ui/browser /usr/share/nginx/html

COPY default.conf /etc/nginx/conf.d/default.conf
# Expose port 80 to the outside world
EXPOSE 80

# Start NGINX server
CMD ["nginx", "-g", "daemon off;"]



