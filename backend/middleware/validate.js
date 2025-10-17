const { validationResult } = require('express-validator');
const { StatusCodes } = require('http-status-codes');

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(StatusCodes.BAD_REQUEST).json({
    message: 'Validation echouee',
    errors: errors.array().map((error) => ({ field: error.param, msg: error.msg })),
  });
};
