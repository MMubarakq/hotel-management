const express = require('express');
const router = express.Router();
const {
  getAllRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  getAvailableRooms
} = require('../controllers/roomController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

// Validation schemas
const createRoomSchema = {
  body: {
    roomNumber: { required: true, type: 'string' },
    type: { required: true, type: 'string', enum: ['single', 'double', 'suite', 'deluxe'] },
    price: { required: true, type: 'number', min: 1 },
    floor: { required: true, type: 'number', min: 0 },
    status: { type: 'string', enum: ['available', 'occupied', 'maintenance'] },
    amenities: { type: 'array' },
    description: { type: 'string' }
  }
};

const updateRoomSchema = {
  body: {
    roomNumber: { type: 'string' },
    type: { type: 'string', enum: ['single', 'double', 'suite', 'deluxe'] },
    price: { type: 'number', min: 1 },
    floor: { type: 'number', min: 0 },
    status: { type: 'string', enum: ['available', 'occupied', 'maintenance'] },
    amenities: { type: 'array' },
    description: { type: 'string' }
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

router.get('/', protect, getAllRooms);
router.get('/available', protect, getAvailableRooms);
router.get('/:id', protect, validate(idParamSchema), getRoomById);
router.post('/', protect, adminOnly, validate(createRoomSchema), createRoom);
router.put('/:id', protect, adminOnly, validate(updateRoomSchema), updateRoom);
router.delete('/:id', protect, adminOnly, validate(idParamSchema), deleteRoom);

module.exports = router;