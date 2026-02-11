import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  purchaser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  ticketItems: [{
    ticketType: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType' },
    quantity: Number,
    pricePerTicket: Number,
    subtotal: Number
  }],
  tickets: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' }],
  pricing: {
    subtotal: Number,
    serviceFee: Number,
    processingFee: Number,
    tax: Number,
    discount: Number,
    total: Number,
    currency: String
  },
  payment: {
    method: String,
    status: String,
    paymentMethod: String,
    applicationFeeAmount: Number,
    stripeConnectAccountId: String,
    stripePaymentIntentId: String
  },
  status: String,
  qrCode: {
    code: String,
    image: String
  },
  promoCode: {
    discount: Number,
    type: String
  },
  orderNumber: String,
  source: { type: String, default: 'web' },
  expiresAt: Date
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;
