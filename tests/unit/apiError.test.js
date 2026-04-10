const ApiError = require('../../src/utils/apiError');

describe('ApiError', () => {
  test('should create an error with status code and message', () => {
    const error = new ApiError(400, 'Bad request');
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Bad request');
    expect(error.isOperational).toBe(true);
  });

  test('badRequest creates 400 error', () => {
    const error = ApiError.badRequest('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Invalid input');
  });

  test('unauthorized creates 401 error', () => {
    const error = ApiError.unauthorized();
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe('Unauthorized');
  });

  test('notFound creates 404 error', () => {
    const error = ApiError.notFound('Not here');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('Not here');
  });

  test('conflict creates 409 error', () => {
    const error = ApiError.conflict('Already exists');
    expect(error.statusCode).toBe(409);
  });

  test('internal creates 500 error', () => {
    const error = ApiError.internal();
    expect(error.statusCode).toBe(500);
  });

  test('should include details when provided', () => {
    const error = new ApiError(400, 'Bad', ['detail1']);
    expect(error.details).toEqual(['detail1']);
  });
});
