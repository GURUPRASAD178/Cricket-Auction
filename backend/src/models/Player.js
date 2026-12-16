const mongoose = require('mongoose');

const ROLES = ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'];
const STATUSES = ['available', 'live', 'sold', 'unsold'];

const bidSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    amount: { type: Number, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Player name is required'], trim: true, minlength: 2, maxlength: 60 },
    role: { type: String, enum: { values: ROLES, message: `Role must be one of: ${ROLES.join(', ')}` }, required: true },
    country: { type: String, required: [true, 'Country is required'], trim: true },
    basePrice: { type: Number, required: [true, 'Base price is required'], min: [0.2, 'Base price must be at least 0.2 Cr'] },
    status: { type: String, enum: STATUSES, default: 'available' },
    currentBid: { type: Number, default: 0 },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    bids: { type: [bidSchema], default: [] },
    soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    soldPrice: { type: Number, default: null },
  },
  { timestamps: true }
);

playerSchema.index({ status: 1 });

module.exports = mongoose.model('Player', playerSchema);
module.exports.ROLES = ROLES;
