const { query } = require('express-validator');
const Invoice = require('../models/Invoice');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

function rangeOrDefault({ from, to }) {
  const now = new Date();
  const start = from ? new Date(from) : new Date(now.getFullYear(), 0, 1);
  const end = to ? new Date(to) : new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  return { start, end };
}

exports.validateRange = [
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
];

exports.salesSummary = catchAsync(async (req, res) => {
  const { start, end } = rangeOrDefault({ from: req.query.from, to: req.query.to });

  const match = { date: { $gte: start, $lte: end } };
  const totals = await Invoice.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: '$total' },
        subtotal: { $sum: '$subtotal' },
        totalTax: { $sum: '$totalTax' },
      },
    },
  ]);

  const paid = await Invoice.aggregate([
    { $match: match },
    { $unwind: { path: '$payments', preserveNullAndEmptyArrays: false } },
    { $group: { _id: null, paid: { $sum: '$payments.amount' } } },
  ]);

  const overdueCount = await Invoice.countDocuments({
    ...match,
    dueDate: { $lt: new Date() },
    status: { $in: ['sent', 'overdue'] },
  });

  const data = {
    period: { from: start, to: end },
    total: totals[0]?.total || 0,
    subtotal: totals[0]?.subtotal || 0,
    totalTax: totals[0]?.totalTax || 0,
    paid: paid[0]?.paid || 0,
    overdueCount,
  };

  return ApiResponse.success(res, data, "Resume du chiffre d'affaires");
});

exports.salesMonthly = catchAsync(async (req, res) => {
  const { start, end } = rangeOrDefault({ from: req.query.from, to: req.query.to });

  const out = await Invoice.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { y: { $year: '$date' }, m: { $month: '$date' } },
        total: { $sum: '$total' },
        subtotal: { $sum: '$subtotal' },
        totalTax: { $sum: '$totalTax' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.y': 1, '_id.m': 1 } },
  ]);

  const data = out.map((entry) => ({
    year: entry._id.y,
    month: entry._id.m,
    total: entry.total,
    subtotal: entry.subtotal,
    totalTax: entry.totalTax,
    count: entry.count,
  }));

  return ApiResponse.success(res, data, "Chiffre d'affaires mensuel");
});

exports.salesByProduct = catchAsync(async (req, res) => {
  const { start, end } = rangeOrDefault({ from: req.query.from, to: req.query.to });

  const out = await Invoice.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    { $unwind: '$items' },
    {
      $lookup: {
        from: 'products',
        localField: 'items.productId',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: '$items.productId',
        name: { $first: { $ifNull: ['$items.description', '$product.name'] } },
        qty: { $sum: '$items.qty' },
        revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.qty'] } },
        vat: {
          $sum: {
            $multiply: ['$items.unitPrice', { $divide: ['$items.vatRate', 100] }, '$items.qty'],
          },
        },
        cost: { $sum: { $multiply: [{ $ifNull: ['$product.purchasePrice', 0] }, '$items.qty'] } },
      },
    },
    {
      $project: {
        name: 1,
        qty: 1,
        revenue: { $round: ['$revenue', 2] },
        vat: { $round: ['$vat', 2] },
        cost: { $round: ['$cost', 2] },
        margin: { $round: [{ $subtract: ['$revenue', '$cost'] }, 2] },
      },
    },
    { $sort: { margin: -1 } },
  ]);

  return ApiResponse.success(res, out, "Chiffre d'affaires et marge par produit");
});
