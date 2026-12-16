const Player = require('../models/Player');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.listPlayers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.role) filter.role = req.query.role;
  const players = await Player.find(filter)
    .select('-bids')
    .populate('soldTo', 'name')
    .sort({ createdAt: 1 });
  res.json({ success: true, data: players });
});

exports.getPlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id).populate('soldTo', 'name').populate('bids.team', 'name');
  if (!player) throw new AppError(404, 'Player not found');
  res.json({ success: true, data: player });
});

exports.createPlayer = asyncHandler(async (req, res) => {
  // Whitelist fields so clients cannot set status, bids, soldTo, etc.
  const { name, role, country, basePrice } = req.body;
  const player = await Player.create({ name, role, country, basePrice });
  res.status(201).json({ success: true, data: player });
});
