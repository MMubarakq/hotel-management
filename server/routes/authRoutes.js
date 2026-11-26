const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const { validate } = require('../middleware/validationMiddleware');

// Validation schemas
const registerSchema = {
  body: {
    name: { required: true, type: 'string', minLength: 2 },
    email: { required: true, type: 'string', email: true },
    password: { required: true, type: 'string', minLength: 6 },
    role: { type: 'string', enum: ['admin', 'receptionist', 'guest'] }
  }
};

const loginSchema = {
  body: {
    email: { required: true, type: 'string', email: true },
    password: { required: true, type: 'string' }
  }
};

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);

module.exports = router;