const { body, param } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const Supplier = require('../models/Supplier');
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
  const created = await Supplier.create(req.body);
  return ApiResponse.success(res, created, 'Fournisseur cree', StatusCodes.CREATED);
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, skip, sort, searchFilter } = getQueryOptions(req, {
    defaultSort: '-createdAt',
    searchable: ['name', 'email', 'phone', 'taxId'],
  });

  const items = await Supplier.find(searchFilter).sort(sort).skip(skip).limit(limit);
  const total = await Supplier.countDocuments(searchFilter);
  return ApiResponse.paginated(res, items, total, page, limit);
});

exports.get = catchAsync(async (req, res) => {
  const item = await Supplier.findById(req.params.id);
  if (!item) return ApiResponse.error(res, 'Fournisseur introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, item);
});

exports.update = catchAsync(async (req, res) => {
  const updated = await Supplier.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  if (!updated) return ApiResponse.error(res, 'Fournisseur introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, updated, 'Fournisseur mis a jour');
});

exports.remove = catchAsync(async (req, res) => {
  const removed = await Supplier.findByIdAndDelete(req.params.id);
  if (!removed) return ApiResponse.error(res, 'Fournisseur introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, {}, 'Fournisseur supprime');
});
