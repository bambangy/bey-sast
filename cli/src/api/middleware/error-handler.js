export function errorHandler(err, req, res, _next) {
  console.error('API Error:', err);

  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred.';

  res.status(status).json({
    error: { code, message, details: err.details || {} }
  });
}
