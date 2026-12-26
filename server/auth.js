import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { DATA_DIR, db } from './db.js';

export const SESSION_COOKIE_NAME = 'hk_cms_session';
const SECRET_FILE = path.join(DATA_DIR, '.jwt_secret');
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function loadOrCreateJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 24) {
    return process.env.JWT_SECRET;
  }
  if (process.env.VERCEL && (process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_API_KEY)) {
    // Derive a stable secret across all serverless instances when JWT_SECRET isn't explicitly set
    return crypto
      .createHash('sha256')
      .update(`hk-cms-jwt:${process.env.CLOUDINARY_CLOUD_NAME || ''}:${process.env.CLOUDINARY_API_KEY || ''}:${process.env.CLOUDINARY_API_SECRET || ''}`)
      .digest('hex');
  }
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

export const JWT_SECRET = loadOrCreateJwtSecret();

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

export function signSessionToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function setSessionCookie(res, token) {
  const secure = process.env.COOKIE_SECURE === 'true' || Boolean(process.env.VERCEL);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  const secure = process.env.COOKIE_SECURE === 'true' || Boolean(process.env.VERCEL);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
  });
}

export function readUserFromCookie(req) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare('SELECT id, email, name, role, avatar_url, created_at, updated_at FROM users WHERE id = ?')
      .get(payload.sub);
    return user || null;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const user = readUserFromCookie(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  req.user = user;
  return next();
}

export function requireCsrf(req, res, next) {
  const header = req.headers['x-requested-with'];
  if (header !== 'XMLHttpRequest') {
    return res.status(403).json({
      error: 'CSRF protection: missing or invalid X-Requested-With header.',
    });
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    return next();
  };
}
