const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const UserSettings = require('../models/UserSettings');
const PasswordResetToken = require('../models/PasswordResetToken');
const { authRequired } = require('../middleware/authMiddleware');

const router = express.Router();

// Tạo token
function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'supersecret';
  return jwt.sign(
    { id: user._id, role: user.role },
    secret,
    { expiresIn: '7d' }
  );
}

// ==================== REGISTER (USER) ====================
router.post('/register', async (req, res) => {
  try {
    const { username, password, confirmPassword } = req.body;
    if (!username || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      password_hash: hash,
      role: 'user'
    });

    await UserSettings.create({ user_id: user._id });

    return res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ==================== LOGIN ====================
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });

    const token = generateToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ==================== 🔥 GET CURRENT USER INFO (role, username) ====================
router.get('/me', authRequired, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('username role');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({
      id: user._id,
      username: user.username,
      role: user.role
    });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ==================== FORGOT PASSWORD (DEMO) ====================
router.post('/forgot-password', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(400).json({ message: 'Username is required' });

    const user = await User.findOne({ username });

    // Không báo user có tồn tại hay không (bảo mật)
    if (!user) {
      return res.json({ message: 'If user exists, a reset token has been generated' });
    }

    const token = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await PasswordResetToken.create({
      user_id: user._id,
      token,
      expires_at: expires
    });

    console.log(`Password reset token for ${username}: ${token}`);

    return res.json({
      message: 'Reset token generated (demo: see token field)',
      token
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// ==================== RESET PASSWORD ====================
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;
    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const record = await PasswordResetToken.findOne({ token });
    if (!record) return res.status(400).json({ message: 'Invalid token' });
    if (record.used) return res.status(400).json({ message: 'Token already used' });
    if (record.expires_at < new Date()) {
      return res.status(400).json({ message: 'Token expired' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(record.user_id, {
      password_hash: hash
    });

    record.used = true;
    await record.save();

    return res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
