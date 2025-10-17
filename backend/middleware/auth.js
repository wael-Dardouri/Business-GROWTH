const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET manquant dans la configuration');
}

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Non autorise' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const userId = payload.id || payload.sub;
    if (!userId) throw new Error('Payload JWT invalide');
    req.user = { id: userId, role: payload.role };
    return next();
  } catch (err) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Token invalide ou expire' });
  }
};
