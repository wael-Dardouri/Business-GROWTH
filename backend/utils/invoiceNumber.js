// backend/utils/invoiceNumber.js
const Invoice = require('../models/Invoice');

async function nextInvoiceNumber(prefix = 'INV') {
  const year = new Date().getFullYear();
  const start = new Date(`${year}-01-01T00:00:00.000Z`);
  const end = new Date(`${year}-12-31T23:59:59.999Z`);

  const last = await Invoice.findOne({ createdAt: { $gte: start, $lte: end } })
    .sort({ createdAt: -1 })
    .select('number')
    .lean();

  let seq = 1;
  if (last && last.number) {
    const m = last.number.match(/(\d{4})-(\d{4})$/);
    if (m && parseInt(m[1], 10) === year) seq = parseInt(m[2], 10) + 1;
  }

  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
}

module.exports = { nextInvoiceNumber };
