const Player = require('../models/Player');
const Team = require('../models/Team');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateBid, minimumNextBid } = require('../utils/bidRules');

const populateLive = (q) =>
  q.populate('highestBidder', 'name').populate('bids.team', 'name');

// GET /api/auction/current -> the player currently being auctioned (or null)
exports.getCurrent = asyncHandler(async (req, res) => {
  const player = await populateLive(Player.findOne({ status: 'live' }));
  res.json({
    success: true,
    data: player ? { ...player.toObject(), minimumNextBid: minimumNextBid(player) } : null,
  });
});

// POST /api/auction/start/:playerId -> put a player up for bidding
exports.startAuction = asyncHandler(async (req, res) => {
  if (await Player.exists({ status: 'live' })) {
    throw new AppError(409, 'Another player is already being auctioned. Close that bidding first.');
  }
  // Atomic: only flips the player if they are still "available"
  const player = await Player.findOneAndUpdate(
    { _id: req.params.playerId, status: 'available' },
    { status: 'live', currentBid: 0, highestBidder: null, bids: [] },
    { new: true }
  );
  if (!player) throw new AppError(409, 'Player not found or not available for auction');
  res.json({ success: true, data: player });
});

// POST /api/auction/bid { teamId, amount }
exports.placeBid = asyncHandler(async (req, res) => {
  const { teamId, amount } = req.body;
  const [player, team] = await Promise.all([Player.findOne({ status: 'live' }), Team.findById(teamId)]);

  const result = validateBid({ player, team, amount });
  if (!result.ok) throw new AppError(result.status, result.message);

  // Atomic update guards against two teams bidding at the same moment:
  // it only succeeds if our bid is still higher than the stored one.
  const updated = await Player.findOneAndUpdate(
    { _id: player._id, status: 'live', currentBid: { $lt: amount } },
    {
      currentBid: amount,
      highestBidder: team._id,
      $push: { bids: { team: team._id, amount } },
    },
    { new: true }
  );
  if (!updated) throw new AppError(409, 'Another bid was placed first. Refresh and try again.');
  res.json({ success: true, data: updated });
});

// POST /api/auction/close -> sell to highest bidder, or mark unsold
exports.closeBidding = asyncHandler(async (req, res) => {
  const player = await Player.findOne({ status: 'live' });
  if (!player) throw new AppError(409, 'No player is currently being auctioned');

  if (!player.highestBidder) {
    player.status = 'unsold';
    await player.save();
    return res.json({ success: true, data: player, message: `${player.name} went unsold` });
  }

  // Atomic purse deduction: fails if the purse can no longer cover the price.
  const team = await Team.findOneAndUpdate(
    { _id: player.highestBidder, purse: { $gte: player.currentBid } },
    { $inc: { purse: -player.currentBid }, $push: { players: player._id } },
    { new: true }
  );
  if (!team) throw new AppError(409, 'Winning team can no longer afford this bid');

  player.status = 'sold';
  player.soldTo = team._id;
  player.soldPrice = player.currentBid;
  await player.save();
  res.json({ success: true, data: player, message: `${player.name} sold to ${team.name} for ${player.soldPrice} Cr` });
});
