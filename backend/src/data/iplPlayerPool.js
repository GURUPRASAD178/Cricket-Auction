const IPL_TEAMS_SOURCE = 'https://www.iplt20.com/teams';
const IPL_STATS_SOURCE = 'https://www.iplt20.com/stats';

const players = [
  { name: 'Virat Kohli', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Rohit Sharma', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Jasprit Bumrah', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Suryakumar Yadav', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Hardik Pandya', role: 'All-rounder', country: 'India', isCapped: true },
  { name: 'Ravindra Jadeja', role: 'All-rounder', country: 'India', isCapped: true },
  { name: 'Rishabh Pant', role: 'Wicketkeeper', country: 'India', isCapped: true },
  { name: 'KL Rahul', role: 'Wicketkeeper', country: 'India', isCapped: true },
  { name: 'Shubman Gill', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Yashasvi Jaiswal', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Sanju Samson', role: 'Wicketkeeper', country: 'India', isCapped: true },
  { name: 'Tilak Varma', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Ruturaj Gaikwad', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Shreyas Iyer', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Axar Patel', role: 'All-rounder', country: 'India', isCapped: true },
  { name: 'Kuldeep Yadav', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Arshdeep Singh', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Mohammed Siraj', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Varun Chakravarthy', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Rinku Singh', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Abhishek Sharma', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Nitish Kumar Reddy', role: 'All-rounder', country: 'India', isCapped: true },
  { name: 'Dhruv Jurel', role: 'Wicketkeeper', country: 'India', isCapped: true },
  { name: 'Rajat Patidar', role: 'Batter', country: 'India', isCapped: true },
  { name: 'Mayank Yadav', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Harshit Rana', role: 'Bowler', country: 'India', isCapped: true },
  { name: 'Travis Head', role: 'Batter', country: 'Australia', isCapped: true },
  { name: 'Pat Cummins', role: 'Bowler', country: 'Australia', isCapped: true },
  { name: 'Mitchell Starc', role: 'Bowler', country: 'Australia', isCapped: true },
  { name: 'Jos Buttler', role: 'Wicketkeeper', country: 'England', isCapped: true },
  { name: 'Phil Salt', role: 'Wicketkeeper', country: 'England', isCapped: true },
  { name: 'Jofra Archer', role: 'Bowler', country: 'England', isCapped: true },
  { name: 'Rashid Khan', role: 'Bowler', country: 'Afghanistan', isCapped: true },
  { name: 'Sunil Narine', role: 'All-rounder', country: 'West Indies', isCapped: true },
  { name: 'Andre Russell', role: 'All-rounder', country: 'West Indies', isCapped: true },
  { name: 'Nicholas Pooran', role: 'Wicketkeeper', country: 'West Indies', isCapped: true },
  { name: 'Kagiso Rabada', role: 'Bowler', country: 'South Africa', isCapped: true },
  { name: 'Heinrich Klaasen', role: 'Wicketkeeper', country: 'South Africa', isCapped: true },
  { name: 'Vaibhav Sooryavanshi', role: 'Batter', country: 'India', isCapped: false },
  { name: 'Priyansh Arya', role: 'Batter', country: 'India', isCapped: false },
];

const statsByName = {
  'Vaibhav Sooryavanshi': {
    stats: { matches: 16, runs: 776, strikeRate: 237.31 },
    statsSeason: 2026,
    statsSourceUrl: IPL_STATS_SOURCE,
  },
};

const data = players.map((player) => ({
  ...player,
  basePrice: player.isCapped ? 2 : 0.3,
  dataSource: 'Curated active IPL player sample',
  dataSnapshotDate: '2026-12-19',
  ...(statsByName[player.name] || {}),
}));

module.exports = {
  data,
  metadata: {
    description: 'Curated active IPL player sample; not a complete auction roster.',
    sourceUrls: [IPL_TEAMS_SOURCE, IPL_STATS_SOURCE],
    snapshotDate: '2026-12-19',
  },
};
