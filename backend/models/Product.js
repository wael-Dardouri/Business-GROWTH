const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    set: (v) => {
      if (typeof v !== 'string') return v;
      const cleaned = v.trim();
      return cleaned.length ? cleaned : undefined;
    }
  },
  category: { type: String, trim: true },
  purchasePrice: { type: Number, default: 0 },
  salePrice: { type: Number, default: 0 },
  stock: { type: Number, default: 0, min: 0 },
  unit: { type: String, default: 'pcs' },
  vatRate: { type: Number, default: 0, min: 0, max: 100 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
