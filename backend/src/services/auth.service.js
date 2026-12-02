const bcrypt = require('bcryptjs');
const userRepo = require('../repositories/user.repo');
const tokenService = require('./token.service');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../errors');

const toPublic = ({ id, name, email, created_at }) => ({ id, name, email, createdAt: created_at });

exports.register = async ({ name, email, password }) => {
  if (await userRepo.findByEmail(email)) throw new ConflictError('An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await userRepo.create({ name, email, passwordHash });
  return { user: toPublic(user), token: tokenService.sign(user) };
};

exports.login = async ({ email, password }) => {
  const user = await userRepo.findByEmail(email);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new UnauthorizedError('Incorrect email or password');
  return { user: toPublic(user), token: tokenService.sign(user) };
};

exports.getById = async (id) => {
  const user = await userRepo.findById(id);
  if (!user) throw new NotFoundError('User not found');
  return toPublic(user);
};

exports.toPublic = toPublic;
