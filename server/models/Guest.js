const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  address: {
    type: String
  },
  idType: {
    type: String,
    enum: ['passport', 'national_id', 'drivers_license'],
    required: true
  },
  idNumber: {
    type: String,
    required: true,
    unique: true
  },
  nationality: {
    type: String
  },
  currentBooking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null
  },
  checkInTime: {
    type: Date,
    default: null
  },
  checkOutTime: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['checked-in', 'checked-out', 'reserved'],
    default: 'reserved'
  }
}, { timestamps: true });

module.exports = mongoose.model('Guest', guestSchema);