const Booking = require('../models/Booking');
const Room = require('../models/room');

// Helper: Calculate nights between two dates
const calculateNights = (checkIn, checkOut) => {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  // Normalize to midnight to avoid timezone issues
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff;
};

// Helper: Check if room has overlapping bookings
const hasOverlappingBooking = async (roomId, checkIn, checkOut, excludeBookingId = null) => {
  const query = {
    room: roomId,
    status: { $nin: ['cancelled', 'checked-out'] },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn }
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  const existing = await Booking.findOne(query);
  return !!existing;
};

// Create booking
exports.createBooking = async (req, res) => {
  try {
    const { roomId, checkIn, checkOut, specialRequests } = req.body;

    // Validate dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
      return res.status(400).json({ message: 'Check-in date cannot be in the past' });
    }

    const nights = calculateNights(checkInDate, checkOutDate);
    if (nights <= 0) {
      return res.status(400).json({ message: 'Check-out date must be after check-in date' });
    }

    // Find the room
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    // Check if room is under maintenance
    if (room.status === 'maintenance') {
      return res.status(400).json({ message: 'Room is under maintenance' });
    }

    // Check for overlapping bookings (prevents double-booking race condition)
    const overlapping = await hasOverlappingBooking(roomId, checkInDate, checkOutDate);
    if (overlapping) {
      return res.status(400).json({ message: 'Room is not available for the selected dates' });
    }

    // Calculate total price
    const totalPrice = nights * room.price;

    // Create booking - room stays 'available' until actual check-in
    const booking = await Booking.create({
      guest: req.user.id,
      room: roomId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      totalPrice,
      specialRequests
    });

    // Populate and return
    const populated = await Booking.findById(booking._id)
      .populate('guest', 'name email')
      .populate('room', 'roomNumber type price');

    res.status(201).json(populated);

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all bookings (admin/receptionist) with pagination
exports.getAllBookings = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;

    const filter = {};
    if (status) filter.status = status;

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('guest', 'name email')
        .populate('room', 'roomNumber type price')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments(filter)
    ]);

    res.json({
      bookings,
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

// Get my bookings (guest) with pagination
exports.getMyBookings = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [bookings, total] = await Promise.all([
      Booking.find({ guest: req.user.id })
        .populate('room', 'roomNumber type price')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments({ guest: req.user.id })
    ]);

    res.json({
      bookings,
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

// Update booking status
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await Booking.findById(req.params.id)
      .populate('guest', 'name email')
      .populate('room', 'roomNumber type price');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // If confirming, check for date overlaps
    if (status === 'confirmed') {
      const overlapping = await hasOverlappingBooking(
        booking.room._id,
        booking.checkIn,
        booking.checkOut,
        booking._id
      );
      if (overlapping) {
        return res.status(400).json({ message: 'Room is not available for the selected dates' });
      }
    }

    // Update booking status
    booking.status = status;
    await booking.save();

    // If checked out or cancelled, make room available again
    if (status === 'checked-out' || status === 'cancelled') {
      await Room.findByIdAndUpdate(booking.room._id, { status: 'available' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete booking
exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Only allow deletion of pending/cancelled bookings
    if (booking.status === 'checked-in') {
      return res.status(400).json({ message: 'Cannot delete a checked-in booking. Check out the guest first.' });
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};