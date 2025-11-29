const express = require('express');
const UserSettings = require('../models/UserSettings');
const User = require('../models/User');
const { authRequired } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Lấy settings của chính user đang đăng nhập
 */
router.get('/me', authRequired, async (req, res) => {
  try {
    let settings = await UserSettings.findOne({ user_id: req.user.id });
    if (!settings) {
      settings = await UserSettings.create({ user_id: req.user.id });
    }
    return res.json(settings);
  } catch (err) {
    console.error('Get settings error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * Cập nhật settings của chính user đang đăng nhập
 */
router.put('/me', authRequired, async (req, res) => {
  try {
    const update = req.body;
    const settings = await UserSettings.findOneAndUpdate(
      { user_id: req.user.id },
      update,
      { new: true, upsert: true }
    );
    return res.json(settings);
  } catch (err) {
    console.error('Update settings error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * Lấy settings của ADMIN để dùng làm "global settings"
 * (Số câu hỏi mỗi lần chơi + Thời gian tổng (giây) cho toàn bộ user)
 */
router.get('/admin-default', authRequired, async (req, res) => {
  try {
    // tìm một user có role = 'admin'
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    let settings = await UserSettings.findOne({ user_id: adminUser._id });
    if (!settings) {
      settings = await UserSettings.create({ user_id: adminUser._id });
    }

    return res.json(settings);
  } catch (err) {
    console.error('Get admin default settings error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
