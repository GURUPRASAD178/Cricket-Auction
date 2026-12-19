const Team = require('../models/Team');
const Player = require('../models/Player');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.listTeams = asyncHandler(async (req, res) => {
  const teams = await Team.find().populate('players', 'name role soldPrice').sort({ name: 1 });
  res.json({ success: true, data: teams });
});

exports.getTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id).populate('players', 'name role country soldPrice');
  if (!team) throw new AppError(404, 'Team not found');
  res.json({ success: true, data: team });
});

exports.createTeam = asyncHandler(async (req, res) => {
  const { name, purse } = req.body;
  const team = await Team.create({ name, ...(purse !== undefined && { purse }) });
  res.status(201).json({ success: true, data: team });
});

exports.updateTeam = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.name !== undefined) update.name = req.body.name;
  if (req.body.purse !== undefined) update.purse = req.body.purse;
  const team = await Team.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!team) throw new AppError(404, 'Team not found');
  res.json({ success: true, data: team });
});

exports.deleteTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new AppError(404, 'Team not found');
  const playerReference = await Player.exists({
    $or: [{ soldTo: team._id }, { highestBidder: team._id }, { 'bids.team': team._id }],
  });
  if (team.players.length > 0 || playerReference) {
    throw new AppError(409, 'Team is referenced by squad or auction history and cannot be deleted');
  }
  await team.deleteOne();
  res.json({ success: true, data: { id: team.id } });
});
