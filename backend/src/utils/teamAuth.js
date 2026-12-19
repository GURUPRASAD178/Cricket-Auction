const crypto = require('crypto');
const Team = require('../models/Team');
const AppError = require('./AppError');
const iplTeams = require('../data/iplTeams');

const TOKEN_TTL_SECONDS = 8 * 60 * 60;
const PASSWORD_KEY_LENGTH = 64;

const normalizeTeamName = (name) => String(name || '').trim().toLowerCase();

function getTeamPasswords() {
  let passwords;
  try {
    passwords = JSON.parse(process.env.TEAM_PASSWORDS_JSON || '');
  } catch {
    throw new AppError(503, 'Team login is not configured. Set TEAM_PASSWORDS_JSON in backend/.env.');
  }
  if (!passwords || typeof passwords !== 'object' || Array.isArray(passwords)) {
    throw new AppError(503, 'Team login is not configured. Set TEAM_PASSWORDS_JSON in backend/.env.');
  }

  const normalized = Object.fromEntries(
    Object.entries(passwords).map(([name, password]) => [normalizeTeamName(name), password])
  );
  const missingTeams = iplTeams
    .map(({ name }) => normalizeTeamName(name))
    .filter((name) => !normalized[name]);
  const invalidPasswords = Object.values(normalized).some((password) => typeof password !== 'string' || password.length < 12);
  const duplicatePasswords = new Set(Object.values(normalized)).size !== Object.keys(normalized).length;
  if (missingTeams.length || invalidPasswords || duplicatePasswords) {
    throw new AppError(503, 'Every configured team password must be unique and at least 12 characters, with credentials set for all ten IPL teams.');
  }
  return normalized;
}

function passwordDigest(password, salt) {
  return crypto.scryptSync(password, salt, PASSWORD_KEY_LENGTH);
}

function createTeamToken(team) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppError(503, 'Team login is not configured. Set JWT_SECRET to at least 32 characters in backend/.env.');
  }
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: team.id,
    role: 'team',
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  })).toString('base64url');
  const content = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(content).digest('base64url');
  return `${content}.${signature}`;
}

function verifyTeamToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('Invalid signing configuration');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, encodedPayload, suppliedSignature] = parts;
  const tokenHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
  if (tokenHeader.alg !== 'HS256' || tokenHeader.typ !== 'JWT') throw new Error('Invalid token header');
  const expected = crypto.createHmac('sha256', secret).update(`${header}.${encodedPayload}`).digest();
  const actual = Buffer.from(suppliedSignature, 'base64url');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    throw new Error('Invalid token signature');
  }
  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  if (payload.role !== 'team' || !payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error('Expired or invalid token');
  }
  return payload;
}

async function authenticateTeam(name, password) {
  const team = await Team.findOne({ name: String(name || '').trim() });
  if (!team) return null;

  const passwords = getTeamPasswords();
  const configuredPassword = passwords[normalizeTeamName(team.name)];
  if (!configuredPassword) {
    throw new AppError(503, `Credentials are not configured for ${team.name}.`);
  }
  const supplied = typeof password === 'string' ? password : '';
  const expectedDigest = passwordDigest(configuredPassword, team.id);
  const suppliedDigest = passwordDigest(supplied, team.id);
  return crypto.timingSafeEqual(expectedDigest, suppliedDigest) ? team : null;
}

function requireTeam(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Team sign-in required to place bids'));
  }
  let payload;
  try {
    payload = verifyTeamToken(token);
  } catch {
    return next(new AppError(401, 'Invalid or expired team session'));
  }
  Team.findById(payload.sub)
    .then((team) => {
      if (!team) return next(new AppError(401, 'Team account no longer exists'));
      req.team = team;
      return next();
    })
    .catch(next);
}

module.exports = { authenticateTeam, createTeamToken, requireTeam };
