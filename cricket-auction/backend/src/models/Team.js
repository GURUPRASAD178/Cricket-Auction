const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Team name is required'], unique: true, trim: true, minlength: 2, maxlength: 40 },
    purse: { type: Number, default: 100, min: [0, 'Purse cannot be negative'] }, // in crore
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);
