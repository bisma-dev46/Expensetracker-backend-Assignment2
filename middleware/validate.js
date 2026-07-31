const validate = (...fields) => (req, res, next) => {
  const missing = fields.filter(field => !req.body[field] && req.body[field] !== false);
  if (missing.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missing.join(', ')}`
    });
  }
  next();
};

module.exports = validate;
