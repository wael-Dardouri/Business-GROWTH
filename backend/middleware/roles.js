const { StatusCodes } = require('http-status-codes');

module.exports = (...allowed) => (req, res, next) => {
  if (!req.user || !allowed.includes(req.user.role)) {
    return res.status(StatusCodes.FORBIDDEN).json({ message: 'Acces refuse' });
  }
  return next();
};
