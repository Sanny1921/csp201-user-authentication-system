const jwt = require('jsonwebtoken');

// Sign a JWT for a user id. Expiry comes from JWT_EXPIRES_IN (default 15 minutes).
const generateToken = (userId) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '15m';
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn });
};

module.exports = generateToken;
