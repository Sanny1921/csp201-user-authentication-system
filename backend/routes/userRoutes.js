const express = require('express');
const { getProfile, getUsers } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', protect, getProfile);
router.get('/', protect, authorize('admin'), getUsers);

module.exports = router;
