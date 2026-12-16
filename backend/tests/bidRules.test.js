const { validateBid, minimumNextBid, MAX_SQUAD_SIZE } = require('../src/utils/bidRules');

const livePlayer = (over = {}) => ({ status: 'live', basePrice: 2, currentBid: 0, highestBidder: null, ...over });
const team = (over = {}) => ({ _id: 't1', purse: 100, players: [], ...over });

describe('minimumNextBid', () => {
  test('is the base price when there are no bids', () => {
    expect(minimumNextBid(livePlayer())).toBe(2);
  });
  test('is current bid + 0.25 Cr once someone has bid', () => {
    expect(minimumNextBid(livePlayer({ currentBid: 5, highestBidder: 't2' }))).toBe(5.25);
  });
});

describe('validateBid', () => {
  test('accepts a valid opening bid at base price', () => {
    expect(validateBid({ player: livePlayer(), team: team(), amount: 2 })).toEqual({ ok: true });
  });

  test('rejects when player is not live', () => {
    const r = validateBid({ player: livePlayer({ status: 'sold' }), team: team(), amount: 2 });
    expect(r.ok).toBe(false);
    expect(r.status).toBe(409);
  });

  test('rejects a non-numeric amount', () => {
    const r = validateBid({ player: livePlayer(), team: team(), amount: '5' });
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  test('rejects a bid below base price', () => {
    const r = validateBid({ player: livePlayer(), team: team(), amount: 1.5 });
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  test('rejects a bid below the minimum increment', () => {
    const p = livePlayer({ currentBid: 5, highestBidder: 't2' });
    expect(validateBid({ player: p, team: team(), amount: 5.1 }).ok).toBe(false);
    expect(validateBid({ player: p, team: team(), amount: 5.25 }).ok).toBe(true);
  });

  test('rejects when team already holds the highest bid', () => {
    const p = livePlayer({ currentBid: 5, highestBidder: 't1' });
    const r = validateBid({ player: p, team: team(), amount: 6 });
    expect(r).toMatchObject({ ok: false, status: 409 });
  });

  test('rejects when purse is insufficient', () => {
    const r = validateBid({ player: livePlayer(), team: team({ purse: 3 }), amount: 4 });
    expect(r).toMatchObject({ ok: false, status: 400 });
    expect(r.message).toMatch(/Insufficient purse/);
  });

  test('rejects when squad is full', () => {
    const full = team({ players: new Array(MAX_SQUAD_SIZE).fill('p') });
    const r = validateBid({ player: livePlayer(), team: full, amount: 2 });
    expect(r).toMatchObject({ ok: false, status: 400 });
    expect(r.message).toMatch(/Squad is full/);
  });

  test('returns 404 when team is missing', () => {
    expect(validateBid({ player: livePlayer(), team: null, amount: 2 })).toMatchObject({ ok: false, status: 404 });
  });
});
