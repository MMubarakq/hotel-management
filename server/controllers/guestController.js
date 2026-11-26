const Guest = require('../models/Guest');
const Booking = require('../models/Booking');
const Room = require('../models/room');

// Create guest profile
exports.createGuest = async (req, res) => {
  try {
    const { phone, address, idType, idNumber, nationality } = req.body;

    // Validate required fields
    if (!phone || !idType || !idNumber) {
      const missingFields = [];
      if (!phone) missingFields.push('phone');
      if (!idType) missingFields.push('idType');
      if (!idNumber) missingFields.push('idNumber');
      return res.status(400).json({
        message: 'Validation failed',
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Check if guest profile already exists
    const existingGuest = await Guest.findOne({ user: req.user.id });
    if (existingGuest) {
      return res.status(400).json({ message: 'Guest profile already exists' });
    }

    const guest = await Guest.create({
      user: req.user.id,
      phone,
      address,
      idType,
      idNumber,
      nationality
    });

    const populated = await Guest.findById(guest._id)
      .populate('user', 'name email');

    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'ID number already registered' });
    }
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: 'Validation failed', error: errors.join(', ') });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all guests (admin/receptionist) with pagination
exports.getAllGuests = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { status } = req.query;

    const filter = {};
    if (status) filter.status = status;

    const [guests, total] = await Promise.all([
      Guest.find(filter)
        .populate('user', 'name email')
        .populate('currentBooking')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Guest.countDocuments(filter)
    ]);

    res.json({
      guests,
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

// Get single guest
exports.getGuestById = async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id)
      .populate('user', 'name email')
      .populate({
        path: 'currentBooking',
        populate: { path: 'room', select: 'roomNumber type price' }
      });
    if (!guest) return res.status(404).json({ message: 'Guest not found' });
    res.json(guest);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid guest ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get my profile
exports.getMyProfile = async (req, res) => {
  try {
    const guest = await Guest.findOne({ user: req.user.id })
      .populate('user', 'name email')
      .populate({
        path: 'currentBooking',
        populate: { path: 'room', select: 'roomNumber type price' }
      });
    if (!guest) return res.status(404).json({ message: 'Guest profile not found' });
    res.json(guest);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update guest profile
exports.updateGuest = async (req, res) => {
  try {
    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('user', 'name email');
    if (!guest) return res.status(404).json({ message: 'Guest not found' });
    res.json(guest);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: 'Validation failed', error: errors.join(', ') });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid guest ID' });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'ID number already registered' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Check in guest
exports.checkIn = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: 'bookingId is required' });
    }

    // Find booking
    const booking = await Booking.findById(bookingId)
      .populate('room');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.status === 'checked-in') {
      return res.status(400).json({ message: 'Guest already checked in' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot check in a cancelled booking' });
    }

    // Find guest profile
    const guest = await Guest.findOne({ user: booking.guest });
    if (!guest) {
      return res.status(404).json({ message: 'Guest profile not found' });
    }

    // Update booking status
    await Booking.findByIdAndUpdate(bookingId, {
      status: 'checked-in'
    });

    // Update room status
    await Room.findByIdAndUpdate(
      booking.room._id,
      { $set: { status: 'occupied' } },
      { runValidators: false }
    );

    // Update guest
    const updatedGuest = await Guest.findByIdAndUpdate(
      guest._id,
      {
        $set: {
          currentBooking: bookingId,
          checkInTime: new Date(),
          checkOutTime: null,
          status: 'checked-in'
        }
      },
      { new: true }
    ).populate('user', 'name email')
     .populate({
       path: 'currentBooking',
       populate: { path: 'room', select: 'roomNumber type price' }
     });

    res.json({ message: 'Guest checked in successfully', guest: updatedGuest });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Check out guest
exports.checkOut = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: 'bookingId is required' });
    }

    // Find booking
    const booking = await Booking.findById(bookingId)
      .populate('room');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.status === 'checked-out') {
      return res.status(400).json({ message: 'Guest already checked out' });
    }

    // Find guest profile
    const guest = await Guest.findOne({ user: booking.guest });
    if (!guest) {
      return res.status(404).json({ message: 'Guest profile not found' });
    }

    // Update booking status
    await Booking.findByIdAndUpdate(bookingId, {
      status: 'checked-out'
    });

    // Update room status back to available
    await Room.findByIdAndUpdate(
      booking.room._id,
      { $set: { status: 'available' } },
      { runValidators: false }
    );

    // Update guest
    const updatedGuest = await Guest.findByIdAndUpdate(
      guest._id,
      {
        $set: {
          currentBooking: null,
          checkOutTime: new Date(),
          status: 'checked-out'
        }
      },
      { new: true }
    ).populate('user', 'name email');

    res.json({ message: 'Guest checked out successfully', guest: updatedGuest });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete guest
exports.deleteGuest = async (req, res) => {
  try {
    const guest = await Guest.findByIdAndDelete(req.params.id);
    if (!guest) return res.status(404).json({ message: 'Guest not found' });
    res.json({ message: 'Guest deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid guest ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};