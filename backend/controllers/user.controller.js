const { body, param } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

const ALLOWED_ROLES = Array.isArray(User.roles) ? User.roles : ['admin', 'accountant', 'sales'];

exports.validateCreate = [
  body('name').trim().isLength({ min: 2 }).withMessage('Nom trop court'),
  body('email').normalizeEmail().isEmail().withMessage('Email invalide'),
  body('password').isLength({ min: 8 }).withMessage('Mot de passe trop court'),
  body('role').isIn(ALLOWED_ROLES).withMessage('Role invalide'),
];

exports.create = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    return ApiResponse.error(res, 'Email deja utilise', StatusCodes.CONFLICT);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: password,
    role,
  });

  return ApiResponse.success(res, { id: user._id }, 'Utilisateur cree', StatusCodes.CREATED);
});

exports.list = catchAsync(async (req, res) => {
  const users = await User.find().lean();
  return ApiResponse.success(res, users);
});

exports.validateId = [param('id').isMongoId()];

exports.get = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return ApiResponse.error(res, 'Utilisateur introuvable', StatusCodes.NOT_FOUND);
  }
  return ApiResponse.success(res, user);
});

exports.remove = catchAsync(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return ApiResponse.error(res, 'Utilisateur introuvable', StatusCodes.NOT_FOUND);
  }
  return ApiResponse.success(res, {}, 'Utilisateur supprime');
});
