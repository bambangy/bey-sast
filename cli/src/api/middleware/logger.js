function formatTimestamp() {
  return new Date().toISOString();
}

export function requestLogger(req, res, next) {
  const start = Date.now();
  const { method, originalUrl, ip } = req;

  // Log request
  console.log(`[${formatTimestamp()}] --> ${method} ${originalUrl} (${ip})`);

  // Capture response
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const level = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO';
    console.log(`[${formatTimestamp()}] <-- ${method} ${originalUrl} ${status} ${duration}ms [${level}]`);
    originalEnd.apply(res, args);
  };

  next();
}

export function errorLogger(err, req, res, next) {
  console.error(`[${formatTimestamp()}] ERROR ${req.method} ${req.originalUrl}`);
  console.error(`  Message: ${err.message}`);
  if (err.stack) {
    console.error(`  Stack: ${err.stack.split('\n').slice(0, 5).join('\n         ')}`);
  }
  next(err);
}
