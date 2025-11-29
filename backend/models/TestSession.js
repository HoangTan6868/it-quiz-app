const mongoose = require('mongoose');

const answerDetailSchema = new mongoose.Schema({
  question_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
  user_answer: { type: mongoose.Schema.Types.Mixed },
  is_correct: { type: Boolean }
}, { _id: false });

const testSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  total_questions: { type: Number, required: true },
  correct_count: { type: Number, required: true },
  score: { type: Number, required: true },
  detail_answers: [answerDetailSchema],
  start_time: { type: Date, default: Date.now },
  end_time: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('TestSession', testSessionSchema);
