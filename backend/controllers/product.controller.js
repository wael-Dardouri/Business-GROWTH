const { body, param } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const Product = require('../models/Product');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const { getQueryOptions } = require('../utils/query');

exports.validateCreate = [
  body('name').isString().notEmpty().withMessage('Nom requis'),
  body('salePrice').optional().isFloat({ min: 0 }),
  body('purchasePrice').optional().isFloat({ min: 0 }),
  body('stock').optional().isInt({ min: 0 }),
  body('vatRate').optional().isFloat({ min: 0, max: 100 }),
];

exports.validateId = [param('id').isMongoId()];

exports.create = catchAsync(async (req, res) => {
  const created = await Product.create(req.body);
  return ApiResponse.success(res, created, 'Produit cree', StatusCodes.CREATED);
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, skip, sort, searchFilter } = getQueryOptions(req, {
    defaultSort: '-createdAt',
    searchable: ['name', 'sku', 'category'],
  });

  const extra = {};
  if (typeof req.query.active !== 'undefined') extra.isActive = req.query.active === 'true';
  if (req.query.category) extra.category = req.query.category;

  const filter = { ...searchFilter, ...extra };

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  return ApiResponse.paginated(res, items, total, page, limit);
});

exports.get = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return ApiResponse.error(res, 'Produit introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, product);
});

exports.update = catchAsync(async (req, res) => {
  const updated = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  if (!updated) return ApiResponse.error(res, 'Produit introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, updated, 'Produit mis a jour');
});

exports.remove = catchAsync(async (req, res) => {
  const removed = await Product.findByIdAndDelete(req.params.id);
  if (!removed) return ApiResponse.error(res, 'Produit introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, {}, 'Produit supprime');
});
