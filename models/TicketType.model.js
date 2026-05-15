import mongoose from 'mongoose';

const ticketTypeSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  name: String,
  description: String,
  pricing: {
    type: { type: String },
    paidType: String,
    fixedPrice: {
      amount: Number
    },
    flexiblePrice: {
      minimumAmount: Number,
      suggestedAmount: Number,
      displayHint: String
    }
  },
  capacity: {
    waitlist: {
      enabled: Boolean,
      currentSize: Number
    },
    isUnlimited: Boolean,
    sold: { type: Number, default: 0 }
  },
  salesPeriod: {
    startDate: Date,
    endDate: Date
  },
  visibility: {
    hidden: Boolean,
    requiresAccessCode: Boolean
  },
  restrictions: {
    minPerOrder: Number,
    maxPerOrder: Number,
    requiresApproval: Boolean,
    ticketIncrementStep: Number
  },
  perks: [String],
  position: Number,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const TicketType = mongoose.model('TicketType', ticketTypeSchema);
export default TicketType;
