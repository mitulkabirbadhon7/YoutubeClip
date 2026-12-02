import { ApiError } from '../../src/utils/apiError.js';

describe('ApiError', () => {
  it('sets statusCode, message, errors, and success=false', () => {
    const err = new ApiError(400, 'Invalid input', [{ field: 'email' }]);

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Invalid input');
    expect(err.success).toBe(false);
    expect(err.data).toBeNull();
    expect(err.errors).toEqual([{ field: 'email' }]);
    expect(err.stack).toBeDefined();
  });

  it('uses default message and wraps non-array errors', () => {
    const err = new ApiError(500, undefined, 'Single error', 'custom-stack');

    expect(err.message).toBe('Something went wrong');
    expect(err.errors).toEqual(['Single error']);
    expect(err.stack).toBe('custom-stack');
  });
});
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
