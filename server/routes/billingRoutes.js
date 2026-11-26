const express = require('express');
const router = express.Router();
const {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  getMyInvoices,
  updatePayment,
  deleteInvoice
} = require('../controllers/billingController');
const { protect, receptionistOrAdmin } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');

// Validation schemas
const createInvoiceSchema = {
  body: {
    bookingId: { required: true, type: 'string' },
    paymentMethod: { required: true, type: 'string', enum: ['cash', 'bank_transfer'] },
    tax: { type: 'number', min: 0 },
    notes: { type: 'string' },
    amountPaid: { type: 'number', min: 0 }
  }
};

const updatePaymentSchema = {
  body: {
    amountPaid: { required: true, type: 'number', min: 1 },
    paymentMethod: { type: 'string', enum: ['cash', 'bank_transfer'] }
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

router.post('/', protect, receptionistOrAdmin, validate(createInvoiceSchema), createInvoice);
router.get('/', protect, receptionistOrAdmin, getAllInvoices);
router.get('/my', protect, getMyInvoices);
router.get('/:id', protect, validate(idParamSchema), getInvoiceById);
router.put('/:id/pay', protect, receptionistOrAdmin, validate(updatePaymentSchema), updatePayment);
router.delete('/:id', protect, receptionistOrAdmin, validate(idParamSchema), deleteInvoice);

module.exports = router;