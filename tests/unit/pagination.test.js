const { paginationMeta } = require('../../src/utils/pagination');

describe('paginationMeta', () => {
  test('should calculate pagination correctly', () => {
    const meta = paginationMeta(100, 1, 20);
    expect(meta).toEqual({
      total: 100,
      page: 1,
      limit: 20,
      totalPages: 5,
      hasNextPage: true,
      hasPrevPage: false,
    });
  });

  test('should handle last page', () => {
    const meta = paginationMeta(100, 5, 20);
    expect(meta.hasNextPage).toBe(false);
    expect(meta.hasPrevPage).toBe(true);
  });

  test('should handle single page', () => {
    const meta = paginationMeta(5, 1, 20);
    expect(meta.totalPages).toBe(1);
    expect(meta.hasNextPage).toBe(false);
    expect(meta.hasPrevPage).toBe(false);
  });
});
