const logger = require('../config/logger');
const { StatusCodes } = require('http-status-codes');

module.exports = (err, req, res, next) => {
  logger.error(err.message, { stack: err.stack });
  const status = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  const message = status === StatusCodes.INTERNAL_SERVER_ERROR ? 'Erreur interne' : err.message;
  res.status(status).json({ message });
};
