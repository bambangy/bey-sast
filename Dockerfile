FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

# 1. Base packages
RUN apt-get update && apt-get install -y \
    curl git unzip python3 python3-pip wget apt-transport-https \
    software-properties-common nginx \
    && rm -rf /var/lib/apt/lists/*

# 2. .NET 8 SDK
RUN wget https://packages.microsoft.com/config/ubuntu/24.04/packages-microsoft-prod.deb -O packages-microsoft-prod.deb \
    && dpkg -i packages-microsoft-prod.deb \
    && rm packages-microsoft-prod.deb \
    && apt-get update \
    && apt-get install -y dotnet-sdk-8.0 \
    && rm -rf /var/lib/apt/lists/*

# 3. Node.js 20 LTS
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

# 4. lizard
RUN pip3 install lizard --break-system-packages

# 5. Horusec
RUN curl -fsSL https://github.com/ZupIT/horusec/releases/latest/download/horusec_linux_amd64 \
    -o /usr/local/bin/horusec \
    && chmod +x /usr/local/bin/horusec

# 6. Create app directory
WORKDIR /app/cli

# 7. Copy package files and install
COPY cli/package.json cli/package-lock.json* ./
RUN npm install --production

# 8. Copy application code
COPY cli/ /app/cli/
COPY dashboard/ /var/www/dashboard/
COPY nginx/default.conf /etc/nginx/sites-available/default
COPY entrypoint.sh /entrypoint.sh

# Make CLI globally available
RUN chmod +x /app/cli/bin/bey-sast.js \
    && ln -s /app/cli/bin/bey-sast.js /usr/local/bin/bey-sast

# Create volume directories
RUN mkdir -p /workspace /output

# Remove default nginx config
RUN rm -f /etc/nginx/sites-enabled/default \
    && ln -s /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default

EXPOSE 8080 3031

RUN chmod +x /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
