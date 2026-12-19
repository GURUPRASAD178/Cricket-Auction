const crypto = require('crypto');
const Admin = require('../models/Admin');
const AppError = require('./AppError');

const TOKEN_TTL_SECONDS = 8 * 60 * 60;
const PASSWORD_KEY_LENGTH = 64;

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, PASSWORD_KEY_LENGTH).toString('hex');
}

function signToken(payload, secret) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const content = `${header}.${encodedPayload}`;
  const signature = crypto.createHmac('sha256', secret).update(content).digest('base64url');
  return `${content}.${signature}`;
}

function verifyToken(token, secret) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, encodedPayload, suppliedSignature] = parts;
  const tokenHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
  if (tokenHeader.alg !== 'HS256' || tokenHeader.typ !== 'JWT') throw new Error('Invalid token header');
  const expectedSignature = crypto.createHmac('sha256', secret).update(`${header}.${encodedPayload}`).digest();
  const actualSignature = Buffer.from(suppliedSignature, 'base64url');
  if (actualSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(actualSignature, expectedSignature)) {
    throw new Error('Invalid token signature');
  }
  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  if (!payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error('Expired or invalid token');
  }
  return payload;
}

async function provisionAdminFromEnvironment() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random secret of at least 32 characters in backend/.env.');
  }
  const count = await Admin.countDocuments();
  if (count > 0) return false;

  const email = process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in backend/.env before first startup.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  await Admin.create({ email, passwordSalt: salt, passwordHash: hashPassword(password, salt) });
  return true;
}

async function authenticateAdmin(email, password) {
  const admin = await Admin.findOne({ email: String(email || '').trim().toLowerCase() })
    .select('+passwordHash +passwordSalt');
  const salt = admin ? admin.passwordSalt : 'invalid-user-salt';
  const expected = admin ? admin.passwordHash : hashPassword('invalid-password', salt);
  const supplied = hashPassword(String(password || ''), salt);
  const valid = crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(supplied, 'hex'));
  return valid && admin ? admin : null;
}

function createAdminToken(admin) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
  const now = Math.floor(Date.now() / 1000);
  return signToken({ sub: admin.id, email: admin.email, iat: now, exp: now + TOKEN_TTL_SECONDS }, secret);
}

function requireAdmin(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  const secret = process.env.JWT_SECRET;
  if (scheme !== 'Bearer' || !token || !secret || secret.length < 32) {
    return next(new AppError(401, 'Admin authentication required'));
  }
  let payload;
  try {
    payload = verifyToken(token, secret);
  } catch {
    return next(new AppError(401, 'Invalid or expired admin session'));
  }
  Admin.findById(payload.sub)
    .then((admin) => {
      if (!admin) return next(new AppError(401, 'Admin account no longer exists'));
      req.admin = admin;
      return next();
    })
    .catch(next);
}

module.exports = {
  TOKEN_TTL_SECONDS,
  authenticateAdmin,
  createAdminToken,
  hashPassword,
  provisionAdminFromEnvironment,
  requireAdmin,
};
