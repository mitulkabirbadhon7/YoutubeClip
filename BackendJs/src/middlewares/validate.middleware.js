import { ApiError } from '../utils/apiError.js';

// Validate request body, query, or params against a Zod schema
export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message
      }));
      return next(new ApiError(400, 'Validation failed', errors));
    }

    // Replace raw input with sanitized/parsed data
    req[target] = parsed.data;
    return next();
  };
}
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
