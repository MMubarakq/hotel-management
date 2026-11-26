// Input validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    // Validate body
    if (schema.body) {
      for (const [field, rules] of Object.entries(schema.body)) {
        const value = req.body[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} is required`);
          continue;
        }

        if (value !== undefined && value !== null && value !== '') {
          if (rules.type === 'string' && typeof value !== 'string') {
            errors.push(`${field} must be a string`);
          }
          if (rules.type === 'number' && typeof value !== 'number') {
            errors.push(`${field} must be a number`);
          }
          if (rules.type === 'date' && isNaN(Date.parse(value))) {
            errors.push(`${field} must be a valid date`);
          }
          if (rules.type === 'array' && !Array.isArray(value)) {
            errors.push(`${field} must be an array`);
          }
          if (rules.enum && !rules.enum.includes(value)) {
            errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
          }
          if (rules.minLength && value.length < rules.minLength) {
            errors.push(`${field} must be at least ${rules.minLength} characters`);
          }
          if (rules.min && typeof value === 'number' && value < rules.min) {
            errors.push(`${field} must be at least ${rules.min}`);
          }
          if (rules.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            errors.push(`${field} must be a valid email`);
          }
        }
      }
    }

    // Validate params
    if (schema.params) {
      for (const [field, rules] of Object.entries(schema.params)) {
        const value = req.params[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} is required`);
          continue;
        }

        if (rules.type === 'objectId' && value && !/^[0-9a-fA-F]{24}$/.test(value)) {
          errors.push(`${field} must be a valid ID`);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: 'Validation failed', errors });
    }

    next();
  };
};

module.exports = { validate };