# One image with the React app and the PHP API. Build it from the project root:
#   docker compose up --build
FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY client/ ./
# Vite writes the build to ../api/public/app
RUN npm run build

FROM php:8.3-apache
RUN docker-php-ext-install pdo_mysql && a2enmod rewrite \
 && sed -ri 's!/var/www/html!/var/www/html/public!g' /etc/apache2/sites-available/000-default.conf \
 && printf '<Directory /var/www/html/public>\n  AllowOverride All\n</Directory>\n' > /etc/apache2/conf-available/app.conf \
 && a2enconf app
COPY api/public/ /var/www/html/public/
COPY api/src/ /var/www/html/src/
COPY --from=client /app/api/public/app /var/www/html/public/app
