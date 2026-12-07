import mongoose from 'mongoose';

const billSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
billDate: { type: String, required: true },
    items: [
      {

        itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: false },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, required: true },
        amount: { type: Number, required: true },
      },
    ],
    totalQty: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    totalProfit: { type: Number, default: 0 },
    profitPercentage: { type: Number, default: 0 },
    prevDues: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    currentDue: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Bill', billSchema);