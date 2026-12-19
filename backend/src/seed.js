require('dotenv').config();
const mongoose = require('mongoose');
const Player = require('./models/Player');
const Team = require('./models/Team');
const { data: players, metadata } = require('./data/iplPlayerPool');

const teams = ['Bengaluru Blazers', 'Mumbai Mariners', 'Chennai Challengers', 'Delhi Dynamos'].map((name) => ({ name }));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricket-auction');
  await Promise.all([Player.deleteMany({}), Team.deleteMany({})]);
  await Player.insertMany(players);
  await Team.insertMany(teams);
  console.log(`Seeded ${players.length} players and ${teams.length} teams from ${metadata.description}`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
