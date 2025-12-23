exports.parsePagination = (query) => {
  const offset = Number.parseInt(query.offset) || 0;
  const limit = Math.min(Number.parseInt(query.limit) || 10, 100); // Max 100 items per page
  const page = Math.floor(offset / limit) + 1;
  
  return { offset, limit, page };
};

exports.formatPagination = (count, limit, offset, page) => {
  return {
    page,
    limit,
    offset,
    total: count,
    pages: Math.ceil(count / limit),
  };
};

exports.sendPaginatedResponse = (res, data, count, pagination, message = "Success") => {
  return res.json({
    success: true,
    message,
    data,
    pagination: exports.formatPagination(count, pagination.limit, pagination.offset, pagination.page),
  });
};

