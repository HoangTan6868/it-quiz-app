const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  content: { type: String, required: true },
  type: { type: String, enum: ['true_false', 'multiple_choice'], required: true },
  options: [{ type: String }], // for multiple_choice
  correct_answer: { type: mongoose.Schema.Types.Mixed, required: true },
  category: { type: String, default: 'General' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);
