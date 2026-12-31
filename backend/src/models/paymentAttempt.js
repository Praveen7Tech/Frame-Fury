const mongoose = require('mongoose')
module.exports = mongoose.model('PaymentAttempt', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  providerId: { type: String, required: true, unique: true },
  paymentId: { type: String, unique: true, sparse: true },
  purpose: { type: String, required: true, enum: ['wallet', 'order', 'retry'] },
  amount: { type: Number, required: true },
  snapshot: Object,
  completed: { type: Boolean, default: false },
  result: Object
}, { timestamps: true }))
