const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Player = require('../src/models/Player');
const Team = require('../src/models/Team');
const iplTeams = require('../src/data/iplTeams');

let mongod;
const teamPasswords = Object.fromEntries([
  ...iplTeams.map(({ name }, index) => [name, `ipl-team-password-${index}-test`]),
  ['Team A', 'team-a-password-test'],
  ['Team B', 'team-b-password-test'],
]);

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-that-is-long-enough-for-team-sessions';
  process.env.TEAM_PASSWORDS_JSON = JSON.stringify(teamPasswords);
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([Player.deleteMany({}), Team.deleteMany({})]);
});

const makePlayer = (over = {}) =>
  request(app).post('/api/players').send({
    name: 'Test Player',
    role: 'Batter',
    country: 'India',
    isCapped: true,
    basePrice: 2,
    ...over,
  });
const makeTeam = (name = 'Team A') => request(app).post('/api/teams').send({ name });
const loginTeam = (name) =>
  request(app).post('/api/team-auth/login').send({ teamName: name, password: teamPasswords[name] });

describe('validation & errors', () => {
  test('team login requires valid configured credentials and returns a team session', async () => {
    await makeTeam('Team A');
    const invalid = await request(app).post('/api/team-auth/login').send({
      teamName: 'Team A',
      password: 'wrong-password',
    });
    expect(invalid.status).toBe(401);

    const login = await loginTeam('Team A');
    expect(login.status).toBe(200);
    expect(login.body.data.team.name).toBe('Team A');
    expect(typeof login.body.data.token).toBe('string');

    const publicCurrent = await request(app).get('/api/auction/current');
    expect(publicCurrent.status).toBe(200);
  });

  test('team login reports incomplete credential configuration explicitly', async () => {
    await makeTeam('Team A');
    const original = process.env.TEAM_PASSWORDS_JSON;
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.TEAM_PASSWORDS_JSON = JSON.stringify({ 'Team A': teamPasswords['Team A'] });
    try {
      const response = await request(app).post('/api/team-auth/login').send({
        teamName: 'Team A',
        password: teamPasswords['Team A'],
      });
      expect(response.status).toBe(503);
      expect(response.body.message).toMatch(/all ten IPL teams/i);
    } finally {
      process.env.TEAM_PASSWORDS_JSON = original;
      consoleError.mockRestore();
    }
  });

  test('rejects an invalid player role with 400', async () => {
    const res = await makePlayer({ role: 'Umpire' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects duplicate team names with 409', async () => {
    await makeTeam('Dup');
    const res = await makeTeam('Dup');
    expect(res.status).toBe(409);
  });

  test('returns 400 for a malformed id and 404 for unknown routes', async () => {
    expect((await request(app).get('/api/players/not-an-id')).status).toBe(400);
    expect((await request(app).get('/api/nope')).status).toBe(404);
  });

  test('ignores client-supplied status when creating a player', async () => {
    const res = await makePlayer({ status: 'sold', soldPrice: 99 });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('available');
    expect(res.body.data.soldPrice).toBeNull();
  });

  test('derives base price from capped status instead of trusting the client', async () => {
    const capped = await makePlayer({ basePrice: 0.3 });
    expect(capped.status).toBe(201);
    expect(capped.body.data.basePrice).toBe(2);
    expect(capped.body.data.isCapped).toBe(true);

    const uncapped = await makePlayer({ name: 'Uncapped Player', isCapped: false, basePrice: 99 });
    expect(uncapped.status).toBe(201);
    expect(uncapped.body.data.basePrice).toBe(0.3);
    expect(uncapped.body.data.isCapped).toBe(false);
  });

  test('requires an explicit capped status', async () => {
    const res = await makePlayer({ isCapped: undefined });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Capped status/);
  });

  test('stores whitelisted player stats and rejects negative values', async () => {
    const res = await makePlayer({
      stats: { matches: 120, runs: 3500, wickets: 24, strikeRate: 132.5, economy: 8.1, careerBest: '113*', ignored: true },
    });
    expect(res.status).toBe(201);
    expect(res.body.data.stats).toEqual({
      matches: 120,
      runs: 3500,
      wickets: 24,
      strikeRate: 132.5,
      economy: 8.1,
      careerBest: '113*',
    });
    const listed = await request(app).get('/api/players');
    expect(listed.body.data[0].stats).toEqual(res.body.data.stats);

    const invalid = await makePlayer({ name: 'Invalid Stats', stats: { wickets: -1 } });
    expect(invalid.status).toBe(400);
  });
});

describe('full auction workflow', () => {
  test('start -> bid -> outbid -> close deducts purse and assigns player', async () => {
    const player = (await makePlayer()).body.data;
    const a = (await makeTeam('Team A')).body.data;
    const b = (await makeTeam('Team B')).body.data;

    expect((await request(app).post(`/api/auction/start/${player._id}`)).status).toBe(200);

    // cannot start a second player while one is live
    const other = (await makePlayer({ name: 'Other' })).body.data;
    expect((await request(app).post(`/api/auction/start/${other._id}`)).status).toBe(409);

    const loginA = await loginTeam('Team A');
    const loginB = await loginTeam('Team B');

    const anonymous = await request(app).post('/api/auction/bid').send({ teamId: a._id, amount: 2 });
    expect(anonymous.status).toBe(401);

    const firstBid = await request(app)
      .post('/api/auction/bid')
      .set('Authorization', `Bearer ${loginA.body.data.token}`)
      .send({ teamId: b._id, amount: 2 });
    expect(firstBid.status).toBe(200);
    expect(String(firstBid.body.data.highestBidder)).toBe(a._id);
    // too-low outbid
    expect((await request(app)
      .post('/api/auction/bid')
      .set('Authorization', `Bearer ${loginB.body.data.token}`)
      .send({ teamId: b._id, amount: 2.1 })).status).toBe(400);
    expect((await request(app)
      .post('/api/auction/bid')
      .set('Authorization', `Bearer ${loginB.body.data.token}`)
      .send({ teamId: a._id, amount: 3 })).status).toBe(200);

    const current = await request(app).get('/api/auction/current');
    expect(current.body.data.currentBid).toBe(3);
    expect(current.body.data.minimumNextBid).toBe(3.25);

    const closed = await request(app).post('/api/auction/close');
    expect(closed.status).toBe(200);
    expect(closed.body.data.status).toBe('sold');

    const teamB = (await request(app).get(`/api/teams/${b._id}`)).body.data;
    expect(teamB.purse).toBe(97);
    expect(teamB.players).toHaveLength(1);
    const teamA = (await request(app).get(`/api/teams/${a._id}`)).body.data;
    expect(teamA.purse).toBe(100);
  });

  test('closing with no bids marks the player unsold', async () => {
    const player = (await makePlayer()).body.data;
    await request(app).post(`/api/auction/start/${player._id}`);
    const res = await request(app).post('/api/auction/close');
    expect(res.body.data.status).toBe('unsold');
  });

  test('bidding with nobody live returns 409', async () => {
    const t = (await makeTeam()).body.data;
    const login = await loginTeam(t.name);
    const res = await request(app)
      .post('/api/auction/bid')
      .set('Authorization', `Bearer ${login.body.data.token}`)
      .send({ teamId: t._id, amount: 2 });
    expect(res.status).toBe(409);
  });
});
