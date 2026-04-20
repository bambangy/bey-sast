#!/bin/bash
# 1. Start Express API server
node /app/cli/src/api/server.js &

# 2. Start nginx (foreground to keep container alive)
nginx -g "daemon off;" &

# 3. Wait for any process to exit
wait
