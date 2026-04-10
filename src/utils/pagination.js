const { PAGINATION } = require('./constants');

function paginate(query, options = {}) {
  const page = Math.max(parseInt(options.page, 10) || PAGINATION.DEFAULT_PAGE, 1);
  const limit = Math.min(
    Math.max(parseInt(options.limit, 10) || PAGINATION.DEFAULT_LIMIT, 1),
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;
  const sort = options.sort || { createdAt: -1 };

  return {
    query: query.sort(sort).skip(skip).limit(limit),
    page,
    limit,
  };
}

function paginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
}

module.exports = { paginate, paginationMeta };
