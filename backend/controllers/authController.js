const jwt = require('jsonwebtoken');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { revokeToken } = require('../utils/tokenBlacklist');

// Shape of the response after signup / login
const authResponse = (user, token) => {
  const decoded = jwt.decode(token);
  return {
    success: true,
    token,
    tokenExpiresAt: new Date(decoded.exp * 1000).toISOString(),
    user: user.toPublicJSON(),
  };
};

// @route  POST /api/auth/register
// @desc   Register a new user (password is hashed by the User model with bcrypt)
// @access Public
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are all required',
        code: 'MISSING_FIELDS',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
        code: 'WEAK_PASSWORD',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        code: 'EMAIL_IN_USE',
      });
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    return res.status(201).json(authResponse(user, token));
  } catch (error) {
    if (error.name === 'ValidationError') {
      const first = Object.values(error.errors)[0];
      return res.status(400).json({ success: false, message: first.message, code: 'VALIDATION_ERROR' });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        code: 'EMAIL_IN_USE',
      });
    }
    console.error('register error:', error);
    return res.status(500).json({ success: false, message: 'Something went wrong, please try again' });
  }
};

// @route  POST /api/auth/login
// @desc   Log in with email + password, returns a JWT
// @access Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
        code: 'MISSING_FIELDS',
      });
    }

    // password has select:false, so ask for it explicitly
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const token = generateToken(user._id);
    return res.status(200).json(authResponse(user, token));
  } catch (error) {
    console.error('login error:', error);
    return res.status(500).json({ success: false, message: 'Something went wrong, please try again' });
  }
};

// @route  GET /api/auth/me
// @desc   Info about the logged in user (protected by JWT middleware)
// @access Private
const getMe = async (req, res) => {
  return res.status(200).json({ success: true, user: req.user.toPublicJSON() });
};

// @route  POST /api/auth/logout
// @desc   Log out: the token is added to the revoked list so it stops working
// @access Private
const logout = async (req, res) => {
  revokeToken(req.token);
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

module.exports = { register, login, getMe, logout };
