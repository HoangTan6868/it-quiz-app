const mongoose = require('mongoose');

const userSettingsSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    unique: true,
    required: true
  },
  bg_music: { type: Boolean, default: false },
  sound_effects: { type: Boolean, default: false },
  timer_per_question: { type: Boolean, default: false },
  question_count: { type: Number, default: 5 },
  timer_total: { type: Number, default: 300 }, // seconds
  avatar: { type: String, default: 'avatar1.png' }
}, { timestamps: true });

module.exports = mongoose.model('UserSettings', userSettingsSchema);
