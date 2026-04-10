const ApiResponse = require('../../src/utils/apiResponse');

describe('ApiResponse', () => {
  let res;

  beforeEach(() => {
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };
  });

  test('success sends 200 with data', () => {
    ApiResponse.success(res, { id: 1 }, 'OK');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'OK',
      data: { id: 1 },
    });
  });

  test('created sends 201', () => {
    ApiResponse.created(res, { id: 1 });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('paginated includes pagination metadata', () => {
    const pagination = { total: 50, page: 1, limit: 20 };
    ApiResponse.paginated(res, [1, 2, 3], pagination);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ pagination }));
  });

  test('noContent sends 204', () => {
    ApiResponse.noContent(res);
    expect(res.status).toHaveBeenCalledWith(204);
  });
});
