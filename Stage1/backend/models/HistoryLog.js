const mongoose = require('mongoose');

const historyLogSchema = new mongoose.Schema({
  action: { type: String, enum: ['delete'], required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId },
  orderName: String,
  orderDescription: String,
  articles: Array,
  priorite: String,
  deadline: Date,
  workflow: Object,
  createdAt: Date,
  deletedAt: { 
    type: Date, 
    default: Date.now,
    index: { expires: '120d' } // Seule déclaration nécessaire
  },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  deletedByName: String,
  deletedByRole: String
});


module.exports = mongoose.model('HistoryLog', historyLogSchema);