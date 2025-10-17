const { body, param } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const mongoose = require('mongoose');

const Invoice = require('../models/Invoice');
const Product = require('../models/Product');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const { getQueryOptions } = require('../utils/query');
const { nextInvoiceNumber } = require('../utils/invoiceNumber');
const { sendMail } = require('../utils/email');
const logger = require('../config/logger');
// const { sendSMS } = require('../utils/sms');

const calcTotals = (items = [], { fodecRate = 0, withholdingRate = 0, stampDuty = 0 } = {}) => {
  let subtotal = 0;
  let totalTax = 0;
  const vatSummaryMap = new Map();

  const computedItems = items.map((item) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const vatRate = Number(item.vatRate) || 0;

    const base = qty * unitPrice;
    const tax = base * (vatRate / 100);

    subtotal += base;
    totalTax += tax;

    const existing = vatSummaryMap.get(vatRate) || { base: 0, tax: 0 };
    existing.base += base;
    existing.tax += tax;
    vatSummaryMap.set(vatRate, existing);

    return {
      ...item,
      qty,
      unitPrice,
      vatRate,
      vatAmount: Math.round(tax * 100) / 100,
      total: Math.round((base + tax) * 100) / 100,
    };
  });

  subtotal = Math.round(subtotal * 100) / 100;
  totalTax = Math.round(totalTax * 100) / 100;
  const total = Math.round((subtotal + totalTax) * 100) / 100;

  const fodecAmount = Math.round((subtotal * (Number(fodecRate) || 0) / 100) * 100) / 100;
  const withholdingAmount = Math.round((subtotal * (Number(withholdingRate) || 0) / 100) * 100) / 100;
  const stamp = Math.round((Number(stampDuty) || 0) * 100) / 100;

  const netPayable = Math.max(Math.round((total + fodecAmount + stamp - withholdingAmount) * 100) / 100, 0);

  const vatSummary = Array.from(vatSummaryMap.entries())
    .map(([rate, values]) => ({
      rate,
      base: Math.round(values.base * 100) / 100,
      tax: Math.round(values.tax * 100) / 100,
    }))
    .sort((a, b) => a.rate - b.rate);

  return {
    items: computedItems,
    subtotal,
    totalTax,
    total,
    fodecAmount,
    withholdingAmount,
    stampDuty: stamp,
    netPayable,
    vatSummary,
  };
};

// VALIDATIONS
exports.validateCreate = [
  body('number').optional().isString(),
  body('client.name').isString().notEmpty(),
  body('items').isArray({ min: 1 }),
  body('items.*.qty').isFloat({ min: 1 }),
  body('items.*.unitPrice').isFloat({ min: 0 }),
  body('items.*.vatRate').optional().isFloat({ min: 0, max: 100 }),
  body('fodecRate').optional().isFloat({ min: 0, max: 5 }),
  body('withholdingRate').optional().isFloat({ min: 0, max: 100 }),
  body('stampDuty').optional().isFloat({ min: 0, max: 1000 }),
];

exports.validateId = [param('id').isMongoId()];

exports.validatePay = [
  param('id').isMongoId(),
  body('amount').isFloat({ gt: 0 }),
  body('method').isString().notEmpty(),
  body('date').optional().isISO8601(),
  body('note').optional().isString(),
];

exports.validateStatus = [
  param('id').isMongoId(),
  body('status').isIn(['draft', 'sent', 'paid', 'overdue']),
];

exports.validateRemind = [
  param('id').isMongoId(),
  body('via').optional().isIn(['email', 'sms', 'both']),
  body('message').optional().isString(),
];

// CREATE
exports.create = catchAsync(async (req, res) => {
  const session = await mongoose.startSession();
  let transactionActive = false;

  try {
    const payload = { ...req.body };
    if (!payload.number) {
      payload.number = await nextInvoiceNumber('INV');
    }

    const fodecRate = Number(payload.fodecRate ?? 0);
    const withholdingRate = Number(payload.withholdingRate ?? 0);
    const stampDuty = Number(payload.stampDuty ?? 0);

    const totals = calcTotals(payload.items || [], { fodecRate, withholdingRate, stampDuty });
    const items = totals.items;

    payload.items = items;
    payload.subtotal = totals.subtotal;
    payload.totalTax = totals.totalTax;
    payload.total = totals.total;
    payload.fodecRate = fodecRate;
    payload.fodecAmount = totals.fodecAmount;
    payload.withholdingRate = withholdingRate;
    payload.withholdingAmount = totals.withholdingAmount;
    payload.stampDuty = totals.stampDuty;
    payload.netPayable = totals.netPayable;
    payload.vatSummary = totals.vatSummary;
    payload.createdBy = req.user?.id;

    const stockWarnings = [];

    let createdInvoice = null;

    try {
      await session.startTransaction();
      transactionActive = true;

      for (const item of items) {
        if (!item.productId) continue;

        const product = await Product.findById(item.productId).session(session);
        if (!product) throw new Error('Produit lie introuvable');

        const currentStock = Number(product.stock ?? 0);
        const qty = Number(item.qty ?? 0);
        const remaining = currentStock - qty;

        if (remaining < 0) {
          stockWarnings.push(`Stock insuffisant pour ${product.name}. Manque ${Math.abs(remaining)} unites.`);
          product.stock = 0;
        } else {
          product.stock = remaining;
        }

        await product.save({ session });
      }

      const createdDocs = await Invoice.create([payload], { session });
      createdInvoice = createdDocs[0];
      await session.commitTransaction();
      transactionActive = false;
    } catch (txErr) {
      if (transactionActive) {
        try {
          await session.abortTransaction();
        } catch (abortErr) {
          logger.error('Echec abort transaction facture', { err: abortErr.message });
        }
        transactionActive = false;
      }

      if (txErr.message?.includes('Transaction numbers are only allowed')) {
        logger.warn('Transactions non supportees - fallback facture simple');
        for (const item of items) {
          if (!item.productId) continue;

          const product = await Product.findById(item.productId);
          if (!product) throw new Error('Produit lie introuvable');

          const currentStock = Number(product.stock ?? 0);
          const qty = Number(item.qty ?? 0);
          const remaining = currentStock - qty;

          if (remaining < 0) {
            stockWarnings.push(`Stock insuffisant pour ${product.name}. Manque ${Math.abs(remaining)} unites.`);
            product.stock = 0;
          } else {
            product.stock = remaining;
          }

          await product.save();
        }

        createdInvoice = await Invoice.create(payload);
      } else {
        throw txErr;
      }
    }

    return ApiResponse.success(
      res,
      { invoice: createdInvoice, warnings: stockWarnings },
      stockWarnings.length ? 'Facture creee avec des alertes de stock' : 'Facture cree',
      StatusCodes.CREATED
    );
  } catch (err) {
    logger.error('Echec creation facture', { err: err.message });
    if (transactionActive) {
      try {
        await session.abortTransaction();
      } catch (abortErr) {
        logger.error('Abort transaction facture echoue', { err: abortErr.message });
      }
    }
    return ApiResponse.error(res, err.message, StatusCodes.BAD_REQUEST);
  } finally {
    session.endSession();
  }
});

// LIST
exports.list = catchAsync(async (req, res) => {
  const { page, limit, skip, sort, searchFilter } = getQueryOptions(req, {
    defaultSort: '-createdAt',
    searchable: ['number', 'client.name'],
  });

  const extraFilter = {};
  if (req.query.status) extraFilter.status = req.query.status;

  const filter = { ...searchFilter, ...extraFilter };

  const [items, total] = await Promise.all([
    Invoice.find(filter).sort(sort).skip(skip).limit(limit),
    Invoice.countDocuments(filter),
  ]);

  return ApiResponse.paginated(res, items, total, page, limit);
});

// GET
exports.get = catchAsync(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) return ApiResponse.error(res, 'Facture introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, invoice);
});

// UPDATE
exports.update = catchAsync(async (req, res) => {
  const existing = await Invoice.findById(req.params.id);
  if (!existing) return ApiResponse.error(res, 'Facture introuvable', StatusCodes.NOT_FOUND);

  const payload = { ...req.body };
  const itemsInput = Array.isArray(payload.items)
    ? payload.items
    : existing.items?.map((item) => item.toObject ? item.toObject() : item);

  const fodecRate = payload.fodecRate !== undefined ? Number(payload.fodecRate) : existing.fodecRate || 0;
  const withholdingRate = payload.withholdingRate !== undefined ? Number(payload.withholdingRate) : existing.withholdingRate || 0;
  const stampDuty = payload.stampDuty !== undefined ? Number(payload.stampDuty) : existing.stampDuty || 0;

  const totals = calcTotals(itemsInput || [], { fodecRate, withholdingRate, stampDuty });

  payload.items = totals.items;
  payload.subtotal = totals.subtotal;
  payload.totalTax = totals.totalTax;
  payload.total = totals.total;
  payload.fodecRate = fodecRate;
  payload.fodecAmount = totals.fodecAmount;
  payload.withholdingRate = withholdingRate;
  payload.withholdingAmount = totals.withholdingAmount;
  payload.stampDuty = totals.stampDuty;
  payload.netPayable = totals.netPayable;
  payload.vatSummary = totals.vatSummary;

  const updated = await Invoice.findByIdAndUpdate(
    req.params.id,
    payload,
    { new: true, runValidators: true }
  );

  return ApiResponse.success(res, updated, 'Facture mise a jour');
});

// PAY
exports.pay = catchAsync(async (req, res) => {
  const { amount, method, date, note } = req.body;
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) return ApiResponse.error(res, 'Facture introuvable', StatusCodes.NOT_FOUND);

  invoice.payments.push({
    amount: Number(amount),
    method,
    date: date ? new Date(date) : new Date(),
    note: note || '',
  });

  const paidTotal = invoice.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const dueAmount = Number(invoice.netPayable || invoice.total || 0);
  if (paidTotal >= dueAmount) invoice.status = 'paid';
  else if (invoice.dueDate && new Date(invoice.dueDate) < new Date()) invoice.status = 'overdue';
  else invoice.status = 'sent';

  await invoice.save();

  return ApiResponse.success(
    res,
    { invoiceId: invoice._id, status: invoice.status, paidTotal, dueAmount },
    'Paiement enregistre'
  );
});

// STATUS
exports.setStatus = catchAsync(async (req, res) => {
  const { status } = req.body;
  const invoice = await Invoice.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!invoice) return ApiResponse.error(res, 'Facture introuvable', StatusCodes.NOT_FOUND);
  return ApiResponse.success(res, invoice, 'Statut mis a jour');
});

// REMIND
exports.remind = catchAsync(async (req, res) => {
  const via = req.body.via || 'email';
  const message =
    req.body.message ||
    'Bonjour,\nMerci de proceder au reglement de votre facture.\nCordialement.';

  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) return ApiResponse.error(res, 'Facture introuvable', StatusCodes.NOT_FOUND);

  const results = {};
  if ((via === 'email' || via === 'both') && invoice.client?.email) {
    const html = `
      <p>Bonjour ${invoice.client.name || ''},</p>
      <p>Rappel de paiement pour la facture <strong>${invoice.number}</strong> d'un montant de <strong>${invoice.total} TND</strong>.</p>
      <p>Echeance: ${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'}</p>
      <p>${message.replace(/\n/g, '<br/>')}</p>
      <p>--<br/>Business GROWTH</p>
    `;
    results.email = await sendMail({
      to: invoice.client.email,
      subject: `Relance facture ${invoice.number}`,
      html,
      text: message,
    });
  }

  // if ((via === 'sms' || via === 'both') && invoice.client?.phone) {
  //   results.sms = await sendSMS({ to: invoice.client.phone, body: `Relance facture ${invoice.number} - Montant: ${invoice.total} TND` });
  // }

  return ApiResponse.success(res, { sent: via, results }, 'Relance effectuee');
});


