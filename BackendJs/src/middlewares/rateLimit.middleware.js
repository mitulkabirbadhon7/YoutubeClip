<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Helper to create consistent 429 JSON rate-limit responses
function createLimiter({ windowMs, max, message, keyGenerator }) {
<<<<<<< HEAD
=======
=======
import rateLimit from 'express-rate-limit';

// Helper to create consistent 429 JSON rate-limit responses
function createLimiter({ windowMs, max, message }) {
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
<<<<<<< HEAD
    keyGenerator,
=======
<<<<<<< HEAD
    keyGenerator,
=======
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278

// Per-user limiter for submitting new video jobs (10 / hour)
export const videoSubmitLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req.ip),
  message: 'Hourly video submission limit reached, please try again later'
});

// Per-user limiter for retrying failed video jobs (5 / hour)
export const videoRetryLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req.ip),
  message: 'Hourly retry limit reached, please try again later'
});
<<<<<<< HEAD

=======
=======
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
