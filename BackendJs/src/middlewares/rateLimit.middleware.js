import rateLimit from 'express-rate-limit';

// Helper to create consistent 429 JSON rate-limit responses
function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      return res.status(429).json({
        statusCode: 429,
        data: null,
        message,
        success: false,
        errors: []
      });
    }
  });
}

// Strict limiter for login/register endpoints
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts, please try again later'
});

// General limiter for authenticated API routes
export const standardLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please slow down'
});
