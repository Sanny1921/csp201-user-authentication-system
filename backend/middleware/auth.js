const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isTokenRevoked } = require('../utils/tokenBlacklist');

// JWT middleware: every protected route runs through here first.
// It checks the token, rejects logged-out and expired tokens, then loads the user.
const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
      code: 'NO_TOKEN',
    });
  }

  if (isTokenRevoked(token)) {
    return res.status(401).json({
      success: false,
      message: 'Session ended, please log in again',
      code: 'TOKEN_REVOKED',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user no longer exists',
        code: 'USER_NOT_FOUND',
      });
    }
    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired, please log in again',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token is invalid',
      code: 'INVALID_TOKEN',
    });
  }
};

// Authorization: route is only allowed for the given roles
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user ? req.user.role : 'guest'}' is not allowed to access this resource`,
      code: 'FORBIDDEN',
    });
  }
  next();
};

module.exports = { protect, authorize };
