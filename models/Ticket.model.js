import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
  ticketType: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType', index: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  purchaser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  ticketNumber: { type: String, unique: true, index: true },
  attendee: {
    name: String,
    email: String,
    phone: String
  },
  pricing: {
    originalPrice: Number,
    finalPrice: Number,
    currency: String
  },
  qrCode: {
    code: { type: String, unique: true, index: true },
    data: String,
    qrDataUrl: String,
    generatedAt: { type: Date, default: Date.now }
  },
  payment_status: { type: Number, enum: [0, 1], default: 0 },
  scan_status: { type: Number, default: 0 },
  scannedAt: Date,
  scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  promoCodeUsage: { type: mongoose.Schema.Types.Mixed, default: null },
  status: { type: String, default: 'active' },
  isValid: { type: Boolean, default: true },
  source: { type: String, default: 'web' },
  transferHistory: [mongoose.Schema.Types.Mixed],
  issuedAt: Date
}, { timestamps: true });

ticketSchema.index({ event: 1, scan_status: 1 });
ticketSchema.index({ event: 1, payment_status: 1 });
ticketSchema.index({ order: 1, event: 1 });
ticketSchema.index({ purchaser: 1, event: 1 });

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
