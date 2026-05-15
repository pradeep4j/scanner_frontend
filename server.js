import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import bcrypt from 'bcrypt';
import winston from 'winston';
import dotenv from 'dotenv';

import Ticket from './models/Ticket.model.js';
import Event from './models/Event.model.js';
import Order from './models/Order.model.js';
import ScanUser from './models/ScanUser.model.js';
import TicketType from './models/TicketType.model.js';
dotenv.config();
console.log("CWD:", process.cwd());
console.log("ENV FILE PORT:", process.env.PORT);
// console.log("ENV FILE MONGO_URI:", process.env.MONGO_URI);

const app = express();
app.set('trust proxy', true);

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'server.log' })
  ]
});

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

// MongoDB Connection
const MONGO_URI = 'mongodb://localhost:27017/tixmojo_30aug';

mongoose.connect(MONGO_URI)
  .then(() => logger.info('Connected to MongoDB'))
  .catch(err => logger.error(`MongoDB connection error: ${err.message}`));

// Health check
app.get('/api/ping', (req, res) => res.send('Backend is alive!'));

// LOGIN - authenticate scanner users
app.post('/api/login', async (req, res) => {
  try {
    const { login, password } = req.body;
    logger.info(`Login Request: ${login}`);

    const user = await ScanUser.findOne({ login, status: true });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials or inactive user' });
    }

    // Compare password with bcrypt hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials or inactive user' });
    }

    logger.info(`Login successful for: ${login}`);
    res.json({
      message: 'Login successful',
      userId: user._id,
      name: user.name,
      organizer_id: user.organizer
    });
  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

// Base URL for images (change this for staging/production)
const IMAGE_BASE_URL = process.env.IMAGE_BASE_URL || 'http://localhost:8777';

// EVENTS - fetch events for scanner
app.get('/api/events', async (req, res) => {
  try {
    const now = new Date();
    const events = await Event.find({
      'basicInfo.status': 'published',
      $or: [
        { 'basicInfo.date': { $gte: now } },
        { 'basicInfo.endDate': { $gte: now } }
      ]
    }).populate('ticketTypes').sort({ 'basicInfo.date': 1 });

    // Format response to match frontend expectations
    const formatted = events.map(e => {
      // Get price range and currency from ticketTypes
      let price_from = null;
      let price_to = null;
      let currency = 'AUD';

      if (e.ticketTypes && e.ticketTypes.length > 0) {
        const prices = e.ticketTypes
          .filter(tt => {
            // Check for fixedPrice.amount or flexiblePrice.minimumAmount
            const hasFixedPrice = tt.pricing?.fixedPrice?.amount !== undefined;
            const hasFlexiblePrice = tt.pricing?.flexiblePrice?.minimumAmount !== undefined;
            return hasFixedPrice || hasFlexiblePrice;
          })
          .map(tt => {
            // Get price from fixedPrice or flexiblePrice
            if (tt.pricing?.fixedPrice?.amount !== undefined) {
              return tt.pricing.fixedPrice.amount;
            }
            if (tt.pricing?.flexiblePrice?.minimumAmount !== undefined) {
              return tt.pricing.flexiblePrice.minimumAmount;
            }
            return 0;
          });

        if (prices.length > 0) {
          price_from = Math.min(...prices);
          price_to = Math.max(...prices);
        }
      }

      // Build full image URL
      let img_src = null;
      if (e.media?.coverImage) {
        // If it's already a full URL, use as-is
        if (e.media.coverImage.startsWith('http')) {
          img_src = e.media.coverImage;
        } else {
          // Prepend base URL for relative paths
          img_src = `${IMAGE_BASE_URL}${e.media.coverImage.startsWith('/') ? '' : '/'}${e.media.coverImage}`;
        }
      }

      // Get venue - show only once if hall_name and hall_adress are same
      const venue = e.location?.customVenue?.address || '';

      return {
        id: e._id,
        title: e.basicInfo.name,
        date_from: e.basicInfo.date,
        event_start_time: e.basicInfo.date ? new Date(e.basicInfo.date).toLocaleString('en-AU', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: 'numeric', minute: '2-digit', hour12: true
        }) : null,
        event_end_time: e.basicInfo.endDate ? new Date(e.basicInfo.endDate).toLocaleString('en-AU', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: 'numeric', minute: '2-digit', hour12: true
        }) : null,
        hall_name: venue,
        hall_adress: venue,
        hall_id: null,
        img_src: img_src,
        price_from: price_from,
        price_to: price_to,
        currency: currency
      };
    });

    res.json(formatted);
  } catch (err) {
    logger.error(`Error fetching events: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// SCAN BARCODE - primary scanning endpoint
app.post('/api/scan-barcode', async (req, res) => {
  try {
    const { barcode, event_id } = req.body;

    if (!event_id || !barcode) {
      return res.status(400).json({ status: 'error', message: 'Missing barcode or event_id' });
    }

    const trimmedBarcode = barcode.trim();

    // Parse QR code - could be JSON with ticketCode or a plain string
    let ticketCode = trimmedBarcode;
    try {
      const qrData = JSON.parse(trimmedBarcode);
      if (qrData.ticketCode) {
        ticketCode = qrData.ticketCode;
      }
    } catch (e) {
      // Not JSON, use as-is (plain barcode/ticketCode)
    }

    logger.info(`Scan request: ticketCode=${ticketCode}, event_id=${event_id}`);

    // Validate event_id as ObjectId
    let eventObjectId;
    try {
      eventObjectId = new mongoose.Types.ObjectId(event_id);
    } catch (e) {
      return res.json({ status: 'error', message: 'Invalid event ID format' });
    }

    // Find ticket by multiple possible fields (qrCode.code, ticketNumber, or _id)
    // The ticketCode in QR might be stored in different fields depending on how tickets were created
    let ticket = await Ticket.findOne({
      'qrCode.code': ticketCode,
      payment_status: 1
    });

    // Fallback: try ticketNumber field
    if (!ticket) {
      ticket = await Ticket.findOne({
        ticketNumber: ticketCode,
        payment_status: 1
      });
      if (ticket) {
        logger.info(`Found ticket by ticketNumber: ${ticketCode}`);
      }
    }

    // Fallback: try _id field (if ticketCode is an ObjectId)
    if (!ticket && mongoose.Types.ObjectId.isValid(ticketCode)) {
      ticket = await Ticket.findOne({
        _id: new mongoose.Types.ObjectId(ticketCode),
        payment_status: 1
      });
      if (ticket) {
        logger.info(`Found ticket by _id: ${ticketCode}`);
      }
    }

    if (!ticket) {
      logger.warn(`Ticket not found for code: ${ticketCode}`);
      return res.json({ status: 'error', message: 'Ticket not found.' });
    }

    // Validate ticket belongs to this event
    if (ticket.event.toString() !== eventObjectId.toString()) {
      return res.json({ status: 'error', message: 'The ticket you are scanning is not attached to this event!' });
    }

    // Check if already scanned
    if (ticket.scan_status === 1) {
      return res.json({ status: 'warning', message: 'You have already entered!' });
    }

    // Update scan_status to 1
    ticket.scan_status = 1;
    ticket.scannedAt = new Date();
    await ticket.save();

    // Get order, ticketType, and event details
    const order = await Order.findById(ticket.order);
    const ticketTypeDoc = await TicketType.findById(ticket.ticketType);
    const eventDoc = await Event.findById(ticket.event);

    const holderName = ticket.attendee?.name || order?.purchaser?.name || 'Unknown';
    const bookingCode = order?.orderNumber || 'Unknown';
    const ticketTypeName = ticketTypeDoc?.name || 'General Admission';
    const venue = eventDoc?.location?.customVenue?.address || '';

    const buyerPayload = {
      holderName: holderName,
      bookingCode: bookingCode,
      ticketTypes: [ticketTypeName],  // Array for multiple ticket types support
      venue: venue,
      // Legacy fields (commented functionality but kept for compatibility)
      fan_zone_name: null,
      row_name: null,
      place_name: null,
      entry_point: null
    };

    logger.info(`Scan success: ${bookingCode}, holder: ${holderName}, ticketType: ${ticketTypeName}`);

    return res.json({
      status: 'success',
      message: `Welcome!`,
      buyer: buyerPayload
    });

  } catch (err) {
    logger.error(`Scan error: ${err.message}`);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// MANUAL ENTRY - check-in/check-out
app.post('/api/manual-entry', async (req, res) => {
  try {
    const { event_id, barcode, action } = req.body;
    logger.info(`Incoming manual-entry body: ${JSON.stringify(req.body)}`);

    if (!event_id || !barcode || !['checkin', 'checkout'].includes(action)) {
      return res.status(400).json({ status: 'error', message: 'Missing or invalid parameters' });
    }

    const trimmedBarcode = barcode.trim();

    // Parse QR JSON if needed
    let ticketCode = trimmedBarcode;
    try {
      const qrData = JSON.parse(trimmedBarcode);
      if (qrData.ticketCode) {
        ticketCode = qrData.ticketCode;
      }
    } catch (e) {
      // Not JSON
    }

    let eventObjectId;
    try {
      eventObjectId = new mongoose.Types.ObjectId(event_id);
    } catch (e) {
      return res.status(400).json({ status: 'error', message: 'Invalid event ID format' });
    }

    const ticket = await Ticket.findOne({
      'qrCode.code': ticketCode,
      event: eventObjectId,
      payment_status: 1
    });

    if (!ticket) {
      return res.status(404).json({ status: 'error', message: 'Ticket not found for barcode' });
    }

    const shouldScan = action === 'checkin' ? 1 : 0;

    if (ticket.scan_status === shouldScan) {
      return res.json({
        status: 'warning',
        message: `This ticket has already been ${action === 'checkin' ? 'checked in' : 'checked out'}.`
      });
    }

    ticket.scan_status = shouldScan;
    if (shouldScan === 1) {
      ticket.scannedAt = new Date();
    }
    await ticket.save();

    return res.json({
      status: 'success',
      message: `Manual ${action === 'checkin' ? 'check-in' : 'check-out'} successful!`
    });
  } catch (err) {
    logger.error(`Manual entry error: ${err.message}`);
    res.status(500).json({ status: 'error', message: 'Failed to update scan status' });
  }
});

// BUYERS - get buyers for an event
app.get('/api/buyers', async (req, res) => {
  try {
    const eventId = req.query.event_id;
    if (!eventId) {
      logger.warn('Missing event_id in /api/buyers request');
      return res.status(400).json({ error: 'Event ID is required' });
    }

    let eventObjectId;
    try {
      eventObjectId = new mongoose.Types.ObjectId(eventId);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid event ID format' });
    }

    const tickets = await Ticket.find({
      event: eventObjectId,
      payment_status: 1
    }).populate('order');

    const results = tickets.map(t => ({
      barcode: t.qrCode?.code || t.ticketNumber,
      booking_code: t.order?.orderNumber || '',  // Booking code like TIX-2AC4EB6860CE
      fan_zone_names: null,
      buyer_names: t.attendee?.name || 'Unknown',
      emails: t.attendee?.email || '',
      phone_numbers: t.attendee?.phone || '',
      scan_status: t.scan_status,
      event_id: t.event,
      seat_id: null,
      hall_id: null,
      entry_point: null,
      row_name: null,
      place_name: null
    }));

    res.json(results);
  } catch (err) {
    logger.error(`Error fetching buyers: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch buyers' });
  }
});

// SEARCH BUYERS
app.get('/api/search-buyers', async (req, res) => {
  try {
    const { event_id, keyword } = req.query;

    if (!event_id || !keyword) {
      return res.status(400).json({ error: 'Missing event_id or keyword' });
    }

    let eventObjectId;
    try {
      eventObjectId = new mongoose.Types.ObjectId(event_id);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid event ID format' });
    }

    const regex = new RegExp(keyword, 'i');

    const tickets = await Ticket.find({
      event: eventObjectId,
      payment_status: 1,
      $or: [
        { 'attendee.name': regex },
        { 'attendee.email': regex },
        { 'attendee.phone': regex },
        { 'qrCode.code': regex },
        { ticketNumber: regex }
      ]
    }).populate('order');

    const results = tickets.map(t => ({
      barcode: t.qrCode?.code || t.ticketNumber,
      booking_code: t.order?.orderNumber || '',  // Booking code like TIX-2AC4EB6860CE
      fan_zone_names: null,
      buyer_names: t.attendee?.name || 'Unknown',
      emails: t.attendee?.email || '',
      phone_numbers: t.attendee?.phone || '',
      scan_status: t.scan_status,
      event_id: t.event,
      seat_id: null,
      hall_id: null,
      entry_point: null,
      row_name: null,
      place_name: null
    }));

    res.json(results);
  } catch (err) {
    logger.error(`Error searching buyers: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch buyer info' });
  }
});

// TICKET DETAILS
app.get('/api/ticket-details', async (req, res) => {
  try {
    const { event_id, booking_code } = req.query;

    if (!event_id || !booking_code) {
      return res.status(400).json({ error: 'Missing event_id or booking_code' });
    }

    let eventObjectId;
    try {
      eventObjectId = new mongoose.Types.ObjectId(event_id);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid event ID format' });
    }

    // booking_code could be an order ID or order number
    let ticket;
    if (mongoose.Types.ObjectId.isValid(booking_code)) {
      ticket = await Ticket.findOne({
        event: eventObjectId,
        order: new mongoose.Types.ObjectId(booking_code)
      }).populate('event').populate('order');
    }

    if (!ticket) {
      // Try matching by orderNumber
      const order = await Order.findOne({ orderNumber: booking_code, event: eventObjectId });
      if (order) {
        ticket = await Ticket.findOne({
          event: eventObjectId,
          order: order._id
        }).populate('event').populate('order');
      }
    }

    if (!ticket) {
      return res.status(404).json({ error: 'No ticket details found' });
    }

    const event = ticket.event;

    res.json({
      event_name: event?.basicInfo?.name || 'Unknown Event',
      fan_zone_name: null,
      name: ticket.attendee?.name || 'Unknown',
      email: ticket.attendee?.email || '',
      tel: ticket.attendee?.phone || '',
      event_id: ticket.event?._id || eventObjectId,
      seat_id: null,
      hall_id: null,
      barcode: ticket.qrCode?.code || ticket.ticketNumber
    });
  } catch (err) {
    logger.error(`Error fetching ticket details: ${err.message}`);
    res.status(500).json({ error: 'Database error' });
  }
});

// DEBUG: Find ticket by code (for troubleshooting)
app.get('/api/debug-ticket/:code', async (req, res) => {
  try {
    const code = req.params.code;
    logger.info(`Debug lookup for: ${code}`);

    // Try all possible fields
    const byQrCode = await Ticket.findOne({ 'qrCode.code': code });
    const byTicketNumber = await Ticket.findOne({ ticketNumber: code });
    const byId = mongoose.Types.ObjectId.isValid(code)
      ? await Ticket.findOne({ _id: code })
      : null;

    // Also search with regex (partial match)
    const byPartialQr = await Ticket.findOne({ 'qrCode.code': { $regex: code, $options: 'i' } });

    res.json({
      searchedCode: code,
      found: {
        byQrCode: byQrCode ? { _id: byQrCode._id, qrCode: byQrCode.qrCode, ticketNumber: byQrCode.ticketNumber, payment_status: byQrCode.payment_status } : null,
        byTicketNumber: byTicketNumber ? { _id: byTicketNumber._id, qrCode: byTicketNumber.qrCode, ticketNumber: byTicketNumber.ticketNumber, payment_status: byTicketNumber.payment_status } : null,
        byId: byId ? { _id: byId._id, qrCode: byId.qrCode, ticketNumber: byId.ticketNumber, payment_status: byId.payment_status } : null,
        byPartialQr: byPartialQr ? { _id: byPartialQr._id, qrCode: byPartialQr.qrCode, ticketNumber: byPartialQr.ticketNumber, payment_status: byPartialQr.payment_status } : null,
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server running on port ${PORT}`);
});
