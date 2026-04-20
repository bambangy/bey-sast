export function authMiddleware(req, res, next) {
  const apiKey = process.env.API_KEY;

  // If no API key configured, auth is disabled
  if (!apiKey) return next();

  const provided = req.headers['x-api-key'];
  if (!provided || provided !== apiKey) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Invalid or missing API key.' }
    });
  }

  next();
}
