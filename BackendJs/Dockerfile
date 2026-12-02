FROM node:20-bookworm-slim

# Install ffmpeg, python3, and yt-dlp for media processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    python3 \
    curl \
    ca-certificates \
  && curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source and ensure writable temp/uploads directories
COPY src ./src
RUN mkdir -p public/temp public/uploads && chown -R node:node /app

USER node

EXPOSE 8000

CMD ["node", "src/index.js"]
