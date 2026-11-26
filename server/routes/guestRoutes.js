const express = require('express');
const router = express.Router();
const {
  createGuest,
  getAllGuests,
  getGuestById,
  getMyProfile,
  updateGuest,
  checkIn,
  checkOut,
  deleteGuest
} = require('../controllers/guestController');
const { protect, receptionistOrAdmin } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

// Validation schemas
const createGuestSchema = {
  body: {
    phone: { required: true, type: 'string' },
    address: { type: 'string' },
    idType: { required: true, type: 'string', enum: ['passport', 'national_id', 'drivers_license'] },
    idNumber: { required: true, type: 'string' },
    nationality: { type: 'string' }
  }
};

const updateGuestSchema = {
  body: {
    phone: { type: 'string' },
    address: { type: 'string' },
    idType: { type: 'string', enum: ['passport', 'national_id', 'drivers_license'] },
    idNumber: { type: 'string' },
    nationality: { type: 'string' }
  },
  params: {
    id: { required: true, type: 'objectId' }
  }
};

const checkInOutSchema = {
  body: {
    bookingId: { required: true, type: 'string' }
  }
};

const idParamSchema = {
  params: {
    id: { required: true, type: 'objectId' }
  }
};

router.post('/', protect, validate(createGuestSchema), createGuest);
router.get('/', protect, receptionistOrAdmin, getAllGuests);
router.get('/me', protect, getMyProfile);
router.get('/:id', protect, receptionistOrAdmin, validate(idParamSchema), getGuestById);
router.put('/checkin', protect, receptionistOrAdmin, validate(checkInOutSchema), checkIn);
router.put('/checkout', protect, receptionistOrAdmin, validate(checkInOutSchema), checkOut);
router.put('/:id', protect, receptionistOrAdmin, validate(updateGuestSchema), updateGuest);
router.delete('/:id', protect, receptionistOrAdmin, validate(idParamSchema), deleteGuest);

module.exports = router;