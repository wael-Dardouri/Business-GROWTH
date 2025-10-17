const { StatusCodes } = require('http-status-codes');

function success(res, data = {}, message = 'ok', status = StatusCodes.OK) {
  return res.status(status).json({ message, data });
}

function error(res, message = 'Une erreur est survenue', status = StatusCodes.BAD_REQUEST, details) {
  const payload = { message };
  if (details) payload.errors = details;
  return res.status(status).json(payload);
}

function paginated(res, items, total, page, limit, message = 'ok') {
  const pages = Math.max(Math.ceil(total / Math.max(limit, 1)), 1);
  return res.status(StatusCodes.OK).json({
    message,
    data: {
      items,
      total,
      page,
      limit,
      pages,
    },
  });
}

module.exports = {
  success,
  error,
  paginated,
};
