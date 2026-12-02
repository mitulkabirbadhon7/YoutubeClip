import { ApiResponse } from '../../src/utils/apiResponse.js';

describe('ApiResponse', () => {
  it('sets success=true for 2xx status codes', () => {
    const res = new ApiResponse(201, { id: '123' }, 'Created');

    expect(res.statusCode).toBe(201);
    expect(res.data).toEqual({ id: '123' });
    expect(res.message).toBe('Created');
    expect(res.success).toBe(true);
  });

  it('sets success=false for 4xx/5xx status codes', () => {
    const res = new ApiResponse(404, null, 'Not found');

    expect(res.statusCode).toBe(404);
    expect(res.success).toBe(false);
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
