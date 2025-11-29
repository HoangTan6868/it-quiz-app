const express = require('express');
const Question = require('../models/Question');
const User = require('../models/User');
const UserSettings = require('../models/UserSettings');
const { authRequired } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * BẮT ĐẦU QUIZ
 * - Lấy số câu hỏi mỗi lần chơi từ settings của ADMIN (global)
 * - Random bấy nhiêu câu hỏi trong bộ câu hỏi
 */
router.get('/start', authRequired, async (req, res) => {
  try {
    // 1. Tìm user có role = admin
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      return res.status(500).json({ message: 'Admin user not found' });
    }

    // 2. Lấy settings của admin
    let adminSettings = await UserSettings.findOne({ user_id: adminUser._id });
    if (!adminSettings) {
      adminSettings = await UserSettings.create({ user_id: adminUser._id });
    }

    let questionCount = Number(adminSettings.question_count || 0);
    if (!Number.isFinite(questionCount) || questionCount <= 0) {
      questionCount = 5; // mặc định nếu admin chưa set
    }

    // 3. Đếm tổng số câu hỏi, tránh lấy hơn số đang có
    const totalQuestions = await Question.countDocuments();
    const size = Math.min(questionCount, totalQuestions || questionCount);

    // 4. Random size câu hỏi
    const questions = await Question.aggregate([
      { $sample: { size } },
      {
        $project: {
          content: 1,
          type: 1,
          options: 1
          // KHÔNG trả về đáp án đúng
        }
      }
    ]);

    return res.json({
      questions,
      question_count: size
    });
  } catch (err) {
    console.error('Quiz start error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * NỘP BÀI QUIZ
 * - Nhận danh sách {question_id, user_answer}
 * - Tra DB để chấm điểm
 * - Trả về số câu đúng, tổng câu, điểm /10
 */
router.post('/submit', authRequired, async (req, res) => {
  try {
    const { answers } = req.body;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: 'Invalid payload' });
    }

    let correctCount = 0;

    for (const item of answers) {
      if (!item || !item.question_id) continue;

      const q = await Question.findById(item.question_id);
      if (!q) continue; // bỏ qua câu không tồn tại

      const userAns = (item.user_answer || '').trim();

      // Chuẩn hóa đáp án đúng từ DB
      let correctAns = '';
      if (q.type === 'true_false') {
        // trong DB có thể lưu boolean hoặc string
        if (typeof q.correct_answer === 'boolean') {
          correctAns = q.correct_answer ? 'true' : 'false';
        } else {
          correctAns = String(q.correct_answer || '').trim();
        }
      } else {
        correctAns = String(q.correct_answer || '').trim();
      }

      if (userAns && userAns === correctAns) {
        correctCount++;
      }
    }

    const totalQuestions = answers.length || 0;
    const score = totalQuestions > 0
      ? Number(((correctCount / totalQuestions) * 10).toFixed(2))
      : 0;

    return res.json({
      result: {
        correct_count: correctCount,
        total_questions: totalQuestions,
        score
      }
    });
  } catch (err) {
    console.error('Submit quiz error:', err);
    return res.status(500).json({ message: 'Server error during submit' });
  }
});

module.exports = router;
