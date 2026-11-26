const express = require('express');
const router = express.Router();
const {
  createBooking,
  getAllBookings,
  getMyBookings,
  updateBookingStatus,
  deleteBooking
} = require('../controllers/bookingController');
const { protect, receptionistOrAdmin } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

// Validation schemas
const createBookingSchema = {
  body: {
    roomId: { required: true, type: 'string' },
    checkIn: { required: true, type: 'date' },
    checkOut: { required: true, type: 'date' },
    specialRequests: { type: 'string' }
  }
};

const updateStatusSchema = {
  body: {
    status: { required: true, type: 'string', enum: ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'] }
  },
  params: {
    id: { required: true, type: 'objectId' }
  }
};

const idParamSchema = {
  params: {
    id: { required: true, type: 'objectId' }
  }
};

router.post('/', protect, validate(createBookingSchema), createBooking);
router.get('/', protect, receptionistOrAdmin, getAllBookings);
router.get('/my', protect, getMyBookings);
router.put('/:id', protect, receptionistOrAdmin, validate(updateStatusSchema), updateBookingStatus);
router.delete('/:id', protect, receptionistOrAdmin, validate(idParamSchema), deleteBooking);

module.exports = router;