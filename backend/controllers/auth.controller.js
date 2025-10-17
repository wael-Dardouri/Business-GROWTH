const { body } = require('express-validator');
const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET manquant dans la configuration');
}

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const ALLOWED_ROLES = Array.isArray(User.roles) ? User.roles : ['admin', 'accountant', 'sales'];

const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const sanitizeUser = (user) => {
  const plain = typeof user.toObject === 'function' ? user.toObject() : user;
  return {
    id: plain._id?.toString ? plain._id.toString() : plain._id,
    name: plain.name,
    email: plain.email,
    role: plain.role,
    isActive: plain.isActive,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

// VALIDATIONS
exports.validateRegister = [
  body('name').trim().notEmpty().withMessage('Nom requis'),
  body('email').normalizeEmail().isEmail().withMessage('Email invalide'),
  body('password').isLength({ min: 8 }).withMessage('Mot de passe trop court'),
  body('role').optional().isIn(ALLOWED_ROLES).withMessage('Role invalide'),
];

exports.validateLogin = [
  body('email').normalizeEmail().isEmail().withMessage('Email invalide'),
  body('password').notEmpty().withMessage('Mot de passe requis'),
];

// REGISTER
exports.register = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return ApiResponse.error(res, 'Cet utilisateur existe deja', StatusCodes.CONFLICT);
  }

  const assignedRole = ALLOWED_ROLES.includes(role) ? role : 'sales';
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash: password,
    role: assignedRole,
  });

  const token = signToken(user);
  const safeUser = sanitizeUser(user);

  return ApiResponse.success(res, { token, user: safeUser }, 'Inscription reussie', StatusCodes.CREATED);
});

// LOGIN
exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.isActive) {
    return ApiResponse.error(res, 'Identifiants invalides', StatusCodes.UNAUTHORIZED);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return ApiResponse.error(res, 'Identifiants invalides', StatusCodes.UNAUTHORIZED);
  }

  const token = signToken(user);
  const safeUser = sanitizeUser(user);
  return ApiResponse.success(res, { token, user: safeUser }, 'Connexion reussie');
});

// ME
exports.me = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return ApiResponse.error(res, 'Utilisateur introuvable', StatusCodes.NOT_FOUND);
  }
  return ApiResponse.success(res, sanitizeUser(user), 'Profil utilisateur');
});
