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

exports.updatePlayer = asyncHandler(async (req, res) => {
  const { name, role, country, isCapped, stats } = req.body;
  const update = {};
  if (name !== undefined) update.name = name;
  if (role !== undefined) update.role = role;
  if (country !== undefined) update.country = country;
  if (isCapped !== undefined) {
    if (typeof isCapped !== 'boolean') throw new AppError(400, 'Capped status must be true or false');
    update.isCapped = isCapped;
    update.basePrice = isCapped ? 2 : 0.3;
  }
  if (stats !== undefined) {
    if (!stats || typeof stats !== 'object' || Array.isArray(stats)) throw new AppError(400, 'Stats must be an object');
    const statFields = ['matches', 'runs', 'wickets', 'strikeRate', 'economy', 'careerBest'];
    update.stats = Object.fromEntries(
      statFields.filter((field) => stats[field] !== undefined).map((field) => [field, stats[field]])
    );
  }
  const player = await Player.findById(req.params.id);
  if (!player) throw new AppError(404, 'Player not found');
  Object.assign(player, update);
  await player.save();
  res.json({ success: true, data: player });
});

exports.deletePlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) throw new AppError(404, 'Player not found');
  const referenced = player.status === 'live' || player.status === 'sold' || player.bids.length > 0;
  const squadReference = await require('../models/Team').exists({ players: player._id });
  if (referenced || squadReference || player.soldTo || player.highestBidder) {
    throw new AppError(409, 'Player is referenced by auction history and cannot be deleted');
  }
  await player.deleteOne();
  res.json({ success: true, data: { id: player.id } });
});
