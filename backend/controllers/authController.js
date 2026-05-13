import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { asyncHandler, slugify } from '../utils/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import { buildDefaultWorkspace, seedStarterWorkspaceData } from '../services/onboardingService.js';

const signToken = (userId) =>
  jwt.sign({ userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  company: user.company,
  avatarUrl: user.avatarUrl,
  workspace: user.workspace,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, company } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  const existingUser = await User.findOne({ email: email?.toLowerCase() });
  if (existingUser) {
    throw new AppError('User already exists with this email address.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    company,
    workspace: buildDefaultWorkspace({ name, company })
  });

  await seedStarterWorkspaceData(user);

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    token,
    user: sanitizeUser(user)
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user)
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, company, avatarUrl } = req.body;

  if (name) {
    req.user.name = name;
  }

  if (company !== undefined) {
    req.user.company = company;
  }

  if (avatarUrl !== undefined) {
    req.user.avatarUrl = avatarUrl;
  }

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(req.user)
  });
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const { name, industry, description, timezone, currency } = req.body;

  if (!name) {
    throw new AppError('Workspace name is required.', 400);
  }

  req.user.workspace = {
    ...req.user.workspace,
    name,
    slug: slugify(name),
    industry: industry || req.user.workspace?.industry || 'SaaS',
    description: description || req.user.workspace?.description || '',
    timezone: timezone || req.user.workspace?.timezone || 'UTC',
    currency: currency || req.user.workspace?.currency || 'USD'
  };

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Workspace updated successfully.',
    user: sanitizeUser(req.user)
  });
});
