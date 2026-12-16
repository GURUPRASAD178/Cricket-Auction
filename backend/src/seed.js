require('dotenv').config();
const mongoose = require('mongoose');
const Player = require('./models/Player');
const Team = require('./models/Team');

const players = [
  { name: 'Virat Kohli', role: 'Batter', country: 'India', basePrice: 2 },
  { name: 'Rohit Sharma', role: 'Batter', country: 'India', basePrice: 2 },
  { name: 'Jasprit Bumrah', role: 'Bowler', country: 'India', basePrice: 2 },
  { name: 'Rashid Khan', role: 'Bowler', country: 'Afghanistan', basePrice: 2 },
  { name: 'Hardik Pandya', role: 'All-rounder', country: 'India', basePrice: 1.5 },
  { name: 'Ben Stokes', role: 'All-rounder', country: 'England', basePrice: 2 },
  { name: 'Rishabh Pant', role: 'Wicketkeeper', country: 'India', basePrice: 2 },
  { name: 'Jos Buttler', role: 'Wicketkeeper', country: 'England', basePrice: 1.5 },
  { name: 'Pat Cummins', role: 'Bowler', country: 'Australia', basePrice: 2 },
  { name: 'Travis Head', role: 'Batter', country: 'Australia', basePrice: 1.5 },
  { name: 'Ravindra Jadeja', role: 'All-rounder', country: 'India', basePrice: 1.5 },
  { name: 'Kuldeep Yadav', role: 'Bowler', country: 'India', basePrice: 1 },
];

const teams = ['Bengaluru Blazers', 'Mumbai Mariners', 'Chennai Challengers', 'Delhi Dynamos'].map((name) => ({ name }));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricket-auction');
  await Promise.all([Player.deleteMany({}), Team.deleteMany({})]);
  await Player.insertMany(players);
  await Team.insertMany(teams);
  console.log(`Seeded ${players.length} players and ${teams.length} teams`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
