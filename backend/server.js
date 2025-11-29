require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const User = require('./models/User');
const bcrypt = require('bcrypt');

// 👇 thêm dòng này để dùng seed câu hỏi
const seedQuestions = require('./seedQuestions');

const authRoutes = require('./routes/authRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const quizRoutes = require('./routes/quizRoutes');
const questionRoutes = require('./routes/questionRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/questions', questionRoutes);

// Health check
app.get('/', (req, res) => {
  res.send('IT Quiz App Backend is running');
});

const PORT = process.env.PORT || 5000;

async function seedAdmin() {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) {
      console.log('Admin user already exists');
      return;
    }
    const hash = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      username: 'admin',
      password_hash: hash,
      role: 'admin'
    });
    console.log('Admin user created: username=admin, password=admin123');
  } catch (err) {
    console.error('Error seeding admin:', err.message);
  }
}

async function start() {
  await connectDB();
  await seedAdmin();      // tạo admin
  await seedQuestions();  // 🌱 tạo 4 câu hỏi mặc định nếu chưa có
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

start();
