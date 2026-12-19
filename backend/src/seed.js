require('dotenv').config();
const mongoose = require('mongoose');
const Player = require('./models/Player');
const Team = require('./models/Team');
const { data: players, metadata } = require('./data/iplPlayerPool');
const teams = require('./data/iplTeams');

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricket-auction');
  const playerOps = players.map((player) => ({
    updateOne: {
      filter: { name: player.name },
      update: {
        $set: player,
        $setOnInsert: { status: 'available', currentBid: 0, bids: [], soldTo: null, soldPrice: null },
      },
      upsert: true,
    },
  }));
  const teamOps = teams.map((team) => ({
    updateOne: { filter: { name: team.name }, update: { $setOnInsert: { ...team, purse: 100, players: [] } }, upsert: true },
  }));
  const [playerResult, teamResult] = await Promise.all([
    Player.bulkWrite(playerOps),
    Team.bulkWrite(teamOps),
  ]);
  const legacyDemoTeams = ['Bengaluru Blazers', 'Mumbai Mariners', 'Chennai Challengers', 'Delhi Dynamos'];
  for (const name of legacyDemoTeams) {
    const team = await Team.findOne({ name });
    if (!team) continue;
    const referenced = team.players.length > 0 || await Player.exists({
      $or: [{ soldTo: team._id }, { highestBidder: team._id }, { 'bids.team': team._id }],
    });
    if (!referenced) await team.deleteOne();
  }
  console.log(
    `Seeded ${playerResult.upsertedCount} new players and ${teamResult.upsertedCount} new IPL teams; existing players and referenced team records were preserved (${metadata.description})`
  );
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
