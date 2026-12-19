const mongoose = require('mongoose');

const ROLES = ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'];
const STATUSES = ['available', 'live', 'sold', 'unsold'];
const BASE_PRICES = [0.3, 2];

const bidSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    amount: { type: Number, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const statsSchema = new mongoose.Schema(
  {
    matches: { type: Number, min: 0 },
    runs: { type: Number, min: 0 },
    wickets: { type: Number, min: 0 },
    strikeRate: { type: Number, min: 0 },
    economy: { type: Number, min: 0 },
    careerBest: { type: String, trim: true, maxlength: 30 },
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Player name is required'], trim: true, minlength: 2, maxlength: 60 },
    role: { type: String, enum: { values: ROLES, message: `Role must be one of: ${ROLES.join(', ')}` }, required: true },
    country: { type: String, required: [true, 'Country is required'], trim: true },
    isCapped: { type: Boolean, required: [true, 'Capped status is required'] },
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      enum: BASE_PRICES,
      validate: {
        validator(value) {
          return this.isCapped === true ? value === 2 : this.isCapped === false && value === 0.3;
        },
        message: 'Base price must be 2 Cr for capped players or 0.3 Cr for uncapped players',
      },
    },
    status: { type: String, enum: STATUSES, default: 'available' },
    currentBid: { type: Number, default: 0 },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    bids: { type: [bidSchema], default: [] },
    soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    soldPrice: { type: Number, default: null },
    stats: { type: statsSchema, default: undefined },
    statsSeason: { type: Number, min: 2008 },
    dataSource: { type: String, trim: true },
    dataSnapshotDate: { type: String, trim: true },
    statsSourceUrl: { type: String, trim: true },
  },
  { timestamps: true }
);

playerSchema.index({ status: 1 });

module.exports = mongoose.model('Player', playerSchema);
module.exports.ROLES = ROLES;
module.exports.BASE_PRICES = BASE_PRICES;
