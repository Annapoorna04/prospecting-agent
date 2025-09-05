# Use Node.js 20.x as the base image
FROM node:20 AS build

# Set the working directory inside the container
WORKDIR /app

# Step 1: Install Node 20.x
RUN npm install -g npm@latest-7

# Step 2: Install Angular CLI 17
RUN npm install -g @angular/cli@17

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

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
