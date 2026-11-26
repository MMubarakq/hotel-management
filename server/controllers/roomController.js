const Room = require('../models/room');

// Get all rooms with pagination and filtering
exports.getAllRooms = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { type, status, minPrice, maxPrice } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const [rooms, total] = await Promise.all([
      Room.find(filter)
        .sort({ roomNumber: 1 })
        .skip(skip)
        .limit(limit),
      Room.countDocuments(filter)
    ]);

    res.json({
      rooms,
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

// Get single room
exports.getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json(room);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid room ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Create room (admin only)
exports.createRoom = async (req, res) => {
  try {
    // Validate required fields before attempting database operation
    const { roomNumber, type, price, floor } = req.body;
    
    if (!roomNumber || !type || !price || !floor) {
      const missingFields = [];
      if (!roomNumber) missingFields.push('roomNumber');
      if (!type) missingFields.push('type');
      if (!price) missingFields.push('price');
      if (!floor) missingFields.push('floor');
      
      return res.status(400).json({ 
        message: 'Validation failed', 
        error: `Missing required fields: ${missingFields.join(', ')}` 
      });
    }

    // Validate price is positive
    if (price <= 0) {
      return res.status(400).json({ message: 'Price must be greater than 0' });
    }

    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (error) {
    // Handle Mongoose validation errors properly
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        error: errors.join(', ') 
      });
    }
    
    // Handle duplicate key error (unique roomNumber)
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        error: 'Room number already exists' 
      });
    }

    // Only actual server errors return 500
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update room (admin only)
exports.updateRoom = async (req, res) => {
  try {
    // Prevent updating roomNumber to empty
    if (req.body.roomNumber === '') {
      return res.status(400).json({ message: 'Room number cannot be empty' });
    }

    const room = await Room.findByIdAndUpdate(
      req.params.id,
      req.body,
      { 
        new: true,
        runValidators: true // Enable schema validation on updates
      }
    );
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json(room);
  } catch (error) {
    // Handle Mongoose validation errors properly
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        error: errors.join(', ') 
      });
    }
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        error: 'Room number already exists' 
      });
    }

    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid room ID' });
    }

    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete room (admin only)
exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json({ message: 'Room deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid room ID' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get available rooms with date availability check
exports.getAvailableRooms = async (req, res) => {
  try {
    const { checkIn, checkOut, type } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { status: { $in: ['available', 'occupied'] } };
    if (type) filter.type = type;

    // If dates provided, check for overlapping bookings
    if (checkIn && checkOut) {
      const Booking = require('../models/Booking');
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);

      if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date format' });
      }

      // Find rooms that have overlapping bookings
      const overlappingBookings = await Booking.find({
        status: { $nin: ['cancelled', 'checked-out'] },
        checkIn: { $lt: checkOutDate },
        checkOut: { $gt: checkInDate }
      }).select('room');

      const bookedRoomIds = overlappingBookings.map(b => b.room);
      filter._id = { $nin: bookedRoomIds };
    }

    const [rooms, total] = await Promise.all([
      Room.find(filter)
        .sort({ roomNumber: 1 })
        .skip(skip)
        .limit(limit),
      Room.countDocuments(filter)
    ]);

    res.json({
      rooms,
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