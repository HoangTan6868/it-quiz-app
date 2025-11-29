const express = require('express');
const Question = require('../models/Question');
const { authRequired, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * 📌 API mới: Đếm số lượng câu hỏi hiện có
 * Dùng cho trang Settings để auto cập nhật số câu hỏi tối đa
 */
router.get('/count', authRequired, async (req, res) => {
  try {
    const total = await Question.countDocuments();
    return res.json({ totalQuestions: total });
  } catch (err) {
    console.error('Get question count error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * 📌 Lấy toàn bộ câu hỏi (chỉ admin)
 */
router.get('/', authRequired, adminOnly, async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    return res.json(questions);
  } catch (err) {
    console.error('Get questions error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * 📌 Tạo câu hỏi mới (admin)
 */
router.post('/', authRequired, adminOnly, async (req, res) => {
  try {
    const { content, type, options, correct_answer, category, difficulty } = req.body;

    if (!content || !type || typeof correct_answer === 'undefined') {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const question = await Question.create({
      content,
      type,
      options: type === 'multiple_choice' ? options : [],
      correct_answer,
      category,
      difficulty,
      created_by: req.user.id
    });

    return res.status(201).json(question);
  } catch (err) {
    console.error('Create question error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * 📌 Cập nhật câu hỏi (admin)
 */
router.put('/:id', authRequired, adminOnly, async (req, res) => {
  try {
    const update = req.body;
    const question = await Question.findByIdAndUpdate(
      req.params.id, 
      update, 
      { new: true }
    );

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    return res.json(question);
  } catch (err) {
    console.error('Update question error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * 📌 Xóa câu hỏi (admin)
 */
router.delete('/:id', authRequired, adminOnly, async (req, res) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    return res.json({ message: 'Question deleted' });
  } catch (err) {
    console.error('Delete question error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
