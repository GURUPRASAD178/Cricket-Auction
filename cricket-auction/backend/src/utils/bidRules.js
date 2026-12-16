const MIN_INCREMENT = 0.25; // crore
const MAX_SQUAD_SIZE = 25;

const round2 = (n) => Math.round(n * 100) / 100;

/** Lowest bid the next bidder is allowed to place. */
function minimumNextBid(player) {
  if (!player.highestBidder) return round2(player.basePrice);
  return round2(player.currentBid + MIN_INCREMENT);
}

/**
 * Pure validation of a bid. No database access, so it is easy to unit test.
 * Returns { ok: true } or { ok: false, status, message }.
 */
function validateBid({ player, team, amount }) {
  if (!player || player.status !== 'live') {
    return { ok: false, status: 409, message: 'This player is not currently up for auction' };
  }
  if (!team) {
    return { ok: false, status: 404, message: 'Team not found' };
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return { ok: false, status: 400, message: 'Bid amount must be a number' };
  }
  if (player.highestBidder && String(player.highestBidder) === String(team._id)) {
    return { ok: false, status: 409, message: 'Your team already holds the highest bid' };
  }
  const min = minimumNextBid(player);
  if (amount < min) {
    return { ok: false, status: 400, message: `Bid must be at least ${min} Cr` };
  }
  if (amount > team.purse) {
    return { ok: false, status: 400, message: `Insufficient purse (${team.purse} Cr remaining)` };
  }
  if (team.players.length >= MAX_SQUAD_SIZE) {
    return { ok: false, status: 400, message: `Squad is full (max ${MAX_SQUAD_SIZE} players)` };
  }
  return { ok: true };
}

module.exports = { MIN_INCREMENT, MAX_SQUAD_SIZE, minimumNextBid, validateBid, round2 };
