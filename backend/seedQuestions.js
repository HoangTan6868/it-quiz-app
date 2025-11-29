const Question = require('./models/Question');

async function seedQuestions() {
  const count = await Question.countDocuments();
  if (count > 0) {
    console.log("Questions already exist, skip seeding.");
    return;
  }

  const questions = [
    {
      content: "HTML là viết tắt của HyperText Markup Language.",
      type: "true_false",
      correct_answer: true,
      category: "Web",
      difficulty: "easy"
    },
    {
      content: "Trong mạng máy tính, giao thức TCP hoạt động không đảm bảo độ tin cậy.",
      type: "true_false",
      correct_answer: false,
      category: "Network",
      difficulty: "easy"
    },
    {
      content: "Port mặc định của giao thức HTTP là bao nhiêu?",
      type: "multiple_choice",
      options: ["20", "80", "443", "21"],
      correct_answer: "B",
      category: "Web",
      difficulty: "easy"
    },
    {
      content: "Ngôn ngữ lập trình nào dưới đây chạy trên trình duyệt?",
      type: "multiple_choice",
      options: ["C++", "Python", "Java", "JavaScript"],
      correct_answer: "D",
      category: "Programming",
      difficulty: "easy"
    }
  ];

  await Question.insertMany(questions);
  console.log("🌱 Seeded 4 default questions!");
}

module.exports = seedQuestions;
