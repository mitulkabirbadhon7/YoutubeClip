import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';

// Normalize all thrown errors into a consistent JSON response
export function errorHandler(err, req, res, _next) {
  let error = err;

  // Wrap non-ApiError exceptions and hide internal messages in production
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
    const message =
      statusCode >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : error.message || 'Internal server error';
    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  // Log 5xx server errors
  if (error.statusCode >= 500) {
    logger.error('Unhandled server error', {
      path: req.originalUrl,
      method: req.method,
      statusCode: error.statusCode,
      message: error.message
    });
  }

  const responseBody = {
    statusCode: error.statusCode,
    data: null,
    message: error.message,
    success: false,
    errors: error.errors
  };

  // Include stack trace only in local development
  if (process.env.NODE_ENV === 'development' && error.stack) {
    responseBody.stack = error.stack;
  }

  return res.status(error.statusCode).json(responseBody);
}
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
