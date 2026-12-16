const Team = require('../models/Team');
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
