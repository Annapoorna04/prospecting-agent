# ====================================
# Stage 1 – Build Angular App
# ====================================
FROM node:20 AS builder

WORKDIR /app

# Install Angular CLI
RUN npm install -g npm@latest @angular/cli@17

# Copy dependency files first (for caching)
COPY package*.json ./
COPY @mobiscroll ./@mobiscroll

# Install dependencies
RUN npm install --force

# Copy source code
COPY . .

# Build based on environment
ARG BUILD_ENV=dev

RUN echo "Building for environment: $BUILD_ENV" && \
    if [ "$BUILD_ENV" = "dev" ]; then npm run build-dev ; \
    elif [ "$BUILD_ENV" = "qa" ]; then npm run build-qa ; \
    elif [ "$BUILD_ENV" = "demo" ]; then npm run build-uat ; \
    else npm run build ; fi


# ====================================
# Stage 2 – Nginx Runtime
# ====================================
FROM nginx:alpine

# Install envsubst
RUN apk add --no-cache gettext

# Copy built app
COPY --from=builder /app/dist/hiperbrains-ui/browser /usr/share/nginx/html

# Copy nginx template
COPY default.conf.template /etc/nginx/templates/default.conf.template

# Start nginx with env substitution
CMD envsubst '$API_URL $SERVER_NAME' \
    < /etc/nginx/templates/default.conf.template \
    > /etc/nginx/conf.d/default.conf && \
    nginx -g 'daemon off;'
