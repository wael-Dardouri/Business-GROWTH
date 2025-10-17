const { body, param } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const Client = require('../models/Client');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const { getQueryOptions } = require('../utils/query');

exports.validateCreate = [
  body('name').isString().notEmpty().withMessage('Nom requis'),
  body('email').optional().isEmail().withMessage('Email invalide'),
  body('phone').optional().isString(),
];

exports.validateId = [param('id').isMongoId()];

exports.create = catchAsync(async (req, res) => {
  const created = await Client.create(req.body);
  return ApiResponse.success(res, created, 'Client cree', StatusCodes.CREATED);
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, skip, sort, searchFilter } = getQueryOptions(req, {
    defaultSort: '-createdAt',
    searchable: ['name', 'email', 'phone', 'taxId'],
  });

  const items = await Client.find(searchFilter).sort(sort).skip(skip).limit(limit);
  const total = await Client.countDocuments(searchFilter);
  return ApiResponse.paginated(res, items, total, page, limit);
});

exports.get = catchAsync(async (req, res) => {
  const item = await Client.findById(req.params.id);
  if (!item) return ApiResponse.error(res, 'Client introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, item);
});

exports.update = catchAsync(async (req, res) => {
  const updated = await Client.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  if (!updated) return ApiResponse.error(res, 'Client introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, updated, 'Client mis a jour');
});

exports.remove = catchAsync(async (req, res) => {
  const removed = await Client.findByIdAndDelete(req.params.id);
  if (!removed) return ApiResponse.error(res, 'Client introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, {}, 'Client supprime');
});
