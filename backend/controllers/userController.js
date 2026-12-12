const User = require('../models/User');

// @route  GET /api/users/profile
// @desc   Logged in user's profile (JWT required)
// @access Private
const getProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'This route is protected by JWT middleware',
    user: req.user.toPublicJSON(),
  });
};

// @route  GET /api/users
// @desc   List all users (JWT + admin role required)
// @access Private/Admin
const getUsers = async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  return res.status(200).json({
    success: true,
    count: users.length,
    users: users.map((user) => user.toPublicJSON()),
  });
};

module.exports = { getProfile, getUsers };
