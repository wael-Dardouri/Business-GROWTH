const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  description: { type: String, trim: true },
  qty: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  vatRate: { type: Number, default: 0, min: 0, max: 100 },
  vatAmount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 }
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  number: { type: String, unique: true, required: true },
  date: { type: Date, default: Date.now },
  dueDate: { type: Date },
  client: {
    name: String,
    email: String,
    address: String,
    phone: String,
    taxId: String
  },
  items: { type: [itemSchema], validate: v => v.length > 0 },
  subtotal: { type: Number, required: true, min: 0 },
  totalTax: { type: Number, required: true, min: 0 },
  fodecRate: { type: Number, default: 0, min: 0, max: 10 },
  fodecAmount: { type: Number, default: 0, min: 0 },
  withholdingRate: { type: Number, default: 0, min: 0, max: 100 },
  withholdingAmount: { type: Number, default: 0, min: 0 },
  stampDuty: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  netPayable: { type: Number, required: true, min: 0 },
  vatSummary: {
    type: [{
      rate: { type: Number, min: 0, max: 100 },
      base: { type: Number, min: 0 },
      tax: { type: Number, min: 0 }
    }],
    default: []
  },
  status: { type: String, enum: ['draft', 'sent', 'paid', 'overdue'], default: 'draft' },
  payments: [{
    date: { type: Date, default: Date.now },
    amount: { type: Number, min: 0 },
    method: { type: String, trim: true },
    note: { type: String, trim: true }
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', invoiceSchema);
