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
  const { name, role, country, isCapped } = req.body;
  if (typeof isCapped !== 'boolean') throw new AppError(400, 'Capped status must be true or false');
  const basePrice = isCapped ? 2 : 0.3;
  const statFields = ['matches', 'runs', 'wickets', 'strikeRate', 'economy', 'careerBest'];
  const stats = req.body.stats && Object.fromEntries(
    statFields
      .filter((field) => req.body.stats[field] !== undefined)
      .map((field) => [field, req.body.stats[field]])
  );
  const player = await Player.create({ name, role, country, isCapped, basePrice, ...(stats && { stats }) });
  res.status(201).json({ success: true, data: player });
});
