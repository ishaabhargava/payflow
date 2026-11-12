const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const BCRYPT_ROUNDS = 12;
// Used when the email doesn't exist, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function signToken(userId) {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function toPublicUser(u) {
  return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt };
}

async function register({ name, email, password }) {
  // Hash BEFORE opening the transaction: bcrypt is slow (~250ms) and we
  // don't want to hold a DB connection and locks while the CPU works.
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { name, email, passwordHash } });
      await tx.wallet.create({ data: { userId: created.id } }); // balance 0, INR
      return created;
    });
    return { user: toPublicUser(user), token: signToken(user.id) };
  } catch (err) {
    // The UNIQUE(email) index is the real duplicate check, not a prior SELECT.
    if (err.code === 'P2002') {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for "no such email" and "wrong password": no account enumeration.
  if (!user || !ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  return { user: toPublicUser(user), token: signToken(user.id) };
}

async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists');
  return toPublicUser(user);
}

module.exports = { register, login, getMe };