import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  basicInfo: {
    name: String,
    description: String,
    category: String,
    date: Date,
    endDate: Date,
    timezone: String,
    status: String,
    tags: [String]
  },
  recurring: {
    isRecurring: Boolean,
    repeatPattern: String,
    selectedDates: [Date],
    timeMode: String,
    timeSlots: [{
      startTime: Date,
      endTime: Date
    }],
    parentEventId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isInstance: Boolean
  },
  location: {
    type: { type: String },
    venue: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue' },
    customVenue: {
      address: String,
      country: String
    },
    onlineUrl: String
  },
  visibility: {
    isPublic: Boolean,
    isListed: Boolean,
    requiresApproval: Boolean
  },
  media: {
    coverImage: String,
    gallery: [String],
    videos: [String]
  },
  ticketTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TicketType' }],
  currency: { type: mongoose.Schema.Types.ObjectId, ref: 'Currency' },
  capacity: {
    sold: { type: Number, default: 0 }
  },
  analytics: {
    views: { type: Number, default: 0 },
    uniqueViews: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    totalTicketsSold: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    sourceTracking: [mongoose.Schema.Types.Mixed]
  },
  seo: {
    metaKeywords: [String],
    slug: String
  },
  settings: {
    allowRefunds: Boolean,
    emailConfirmation: Boolean,
    transferPolicy: {
      allowed: Boolean
    }
  },
  isFeatured: { type: Boolean, default: false },
  attendees: [mongoose.Schema.Types.Mixed],
  publishedAt: Date
}, { timestamps: true });

const Event = mongoose.model('Event', eventSchema);
export default Event;
