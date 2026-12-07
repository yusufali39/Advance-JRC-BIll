import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['Boys', 'Girls', 'Infants', 'Unisex'],
      default: 'Boys',
    },
    supplier: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 },
    purchasePrice: { type: Number, default: 0, min: 0 },
    qty: { type: Number, required: true, min: 0, default: 0 },
    threshold: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true }
);

itemSchema.virtual('status').get(function () {
  if (this.qty === 0) return 'Out of stock';
  if (this.qty <= this.threshold) return 'Low stock';
  return 'In stock';
});

itemSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Item', itemSchema);