const { data: players, metadata } = require('../src/data/iplPlayerPool');

describe('curated IPL player pool', () => {
  test('contains 40 unique players with valid identity and capped-price data', () => {
    expect(players).toHaveLength(40);
    expect(new Set(players.map((player) => player.name)).size).toBe(players.length);
    for (const player of players) {
      expect(player.name).toBeTruthy();
      expect(player.country).toBeTruthy();
      expect(['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper']).toContain(player.role);
      expect(typeof player.isCapped).toBe('boolean');
      expect(player.basePrice).toBe(player.isCapped ? 2 : 0.3);
      expect(player.dataSource).toBeTruthy();
      expect(player.dataSnapshotDate).toBe(metadata.snapshotDate);
    }
  });

  test('records the source and season for available statistics', () => {
    expect(metadata.sourceUrls).toContain('https://www.iplt20.com/stats');
    const withStats = players.filter((player) => player.stats);
    expect(withStats.length).toBeGreaterThan(0);
    for (const player of withStats) {
      expect(player.statsSeason).toBeTruthy();
      expect(player.statsSourceUrl).toBe('https://www.iplt20.com/stats');
    }
  });
});
