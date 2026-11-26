const Invoice = require('../models/Invoice');
const Booking = require('../models/Booking');

// Generate invoice number
const generateInvoiceNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `INV-${year}${month}-${random}`;
};

// Helper: Calculate nights between two dates
const calculateNights = (checkIn, checkOut) => {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff;
};

// Create invoice
exports.createInvoice = async (req, res) => {
  try {
    const { bookingId, paymentMethod, tax, notes, amountPaid } = req.body;

    // Validate required fields
    if (!bookingId || !paymentMethod) {
      return res.status(400).json({ message: 'bookingId and paymentMethod are required' });
    }

    // Find booking
    const booking = await Booking.findById(bookingId)
      .populate('room', 'roomNumber type price')
      .populate('guest', 'name email');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if invoice already exists
    const existingInvoice = await Invoice.findOne({ booking: bookingId });
    if (existingInvoice) {
      return res.status(400).json({ message: 'Invoice already exists for this booking' });
    }

    // Build invoice items
    const nights = calculateNights(booking.checkIn, booking.checkOut);

    const items = [
      {
        description: `Room ${booking.room.roomNumber} (${booking.room.type}) - ${nights} night(s)`,
        quantity: nights,
        unitPrice: booking.room.price,
        total: nights * booking.room.price
      }
    ];

    const subTotal = items.reduce((sum, item) => sum + item.total, 0);
    const taxAmount = tax ? (subTotal * tax) / 100 : 0;
    const totalAmount = subTotal + taxAmount;
    const paid = amountPaid || 0;
    const balance = totalAmount - paid;

    // Determine payment status
    let paymentStatus = 'unpaid';
    if (paid >= totalAmount) paymentStatus = 'paid';
    else if (paid > 0) paymentStatus = 'partial';

    // Create invoice
    const invoice = await Invoice.create({
      booking: bookingId,
      guest: booking.guest._id,
      items,
      subTotal,
      tax: taxAmount,
      totalAmount,
      paymentMethod,
      paymentStatus,
      amountPaid: paid,
      balance,
      notes,
      invoiceNumber: generateInvoiceNumber()
    });

    // Update booking payment status
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: paymentStatus === 'paid' ? 'paid' : 'unpaid'
    });

    const populated = await Invoice.findById(invoice._id)
      .populate('booking')
      .populate('guest', 'name email');

    res.status(201).json(populated);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Invoice number already exists, try again' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all invoices with pagination
exports.getAllInvoices = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { paymentStatus } = req.query;

    const filter = {};
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const [invoices, total] = await Promise.all([
      Invoice.find(filter)
        .populate('guest', 'name email')
        .populate({
          path: 'booking',
          populate: { path: 'room', select: 'roomNumber type price' }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Invoice.countDocuments(filter)
    ]);

    res.json({
      invoices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single invoice
exports.getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('guest', 'name email')
      .populate({
        path: 'booking',
        populate: { path: 'room', select: 'roomNumber type price' }
      });
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json(invoice);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get my invoices (guest) with pagination
exports.getMyInvoices = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      Invoice.find({ guest: req.user.id })
        .populate({
          path: 'booking',
          populate: { path: 'room', select: 'roomNumber type price' }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Invoice.countDocuments({ guest: req.user.id })
    ]);

    res.json({
      invoices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update payment
exports.updatePayment = async (req, res) => {
  try {
    const { amountPaid, paymentMethod } = req.body;

    if (!amountPaid || amountPaid <= 0) {
      return res.status(400).json({ message: 'Valid amountPaid is required' });
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    const newAmountPaid = invoice.amountPaid + amountPaid;
    const balance = invoice.totalAmount - newAmountPaid;

    let paymentStatus = 'unpaid';
    if (newAmountPaid >= invoice.totalAmount) paymentStatus = 'paid';
    else if (newAmountPaid > 0) paymentStatus = 'partial';

    const updated = await Invoice.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          amountPaid: newAmountPaid,
          balance,
          paymentStatus,
          paymentMethod
        }
      },
      { new: true }
    ).populate('guest', 'name email')
     .populate({
       path: 'booking',
       populate: { path: 'room', select: 'roomNumber type price' }
     });

    // Update booking payment status
    await Booking.findByIdAndUpdate(invoice.booking, {
      paymentStatus: paymentStatus === 'paid' ? 'paid' : 'unpaid'
    });

    res.json(updated);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete invoice
exports.deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};