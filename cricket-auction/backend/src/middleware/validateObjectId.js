const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

// Rejects malformed ids early so we return 400 instead of a Mongoose CastError 500.
module.exports = (...params) => (req, res, next) => {
  for (const p of params) {
    const value = req.params[p];
    if (!mongoose.isValidObjectId(value)) {
      return next(new AppError(400, `Invalid ${p}`));
    }
  }
  next();
};
