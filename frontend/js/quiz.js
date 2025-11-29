let quizQuestions = [];
let totalTimerInterval = null;

// settings của user (nhạc, sound, avatar,...)
let userSettings = null;

// audio
let bgAudio = null;
let correctAudio = null;
let wrongAudio = null;

document.addEventListener("DOMContentLoaded", () => {
  requireAuth();

  const token = getToken();
  const quizContainer = document.getElementById("quizContainer");
  const resultEl = document.getElementById("quizResult");
  const timerEl = document.getElementById("quizTimer");
  const submitBtn = document.getElementById("submitQuizBtn");

  // ==================== LOAD QUIZ ====================
  async function loadQuiz() {
    try {
      // 1. Lấy settings cá nhân để biết nhạc / sound / avatar
      await loadUserSettings();

      // 2. Lấy danh sách câu hỏi
      const res = await fetch(`${API_BASE_URL}/api/quiz/start`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (!res.ok) {
        quizContainer.textContent =
          data.message || "Không tải được câu hỏi";
        return;
      }

      quizQuestions = data.questions || [];
      renderQuestions();

      // 3. Bắt đầu timer dựa trên settings của admin
      await startTotalTimer();

      // 4. Bắt đầu nhạc nền (nếu user bật)
      startBackgroundMusic();
    } catch (err) {
      console.error(err);
      quizContainer.textContent = "Error connecting to server";
    }
  }

  // ==================== LẤY SETTINGS USER (NHẠC / SOUND / AVATAR) ====================
  async function loadUserSettings() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const settings = await res.json();
      if (!res.ok) return;

      userSettings = settings;

      // setup audio theo settings
      setupAudioFromSettings(settings);

      // hiển thị avatar nếu có
      updateAvatarFromSettings(settings);
    } catch (err) {
      console.error("Load user settings error:", err);
    }
  }

  function setupAudioFromSettings(settings) {
    // Nhạc nền
    if (settings.bg_music) {
      bgAudio = new Audio("./assets/audio/bg-music.mp3");
      bgAudio.loop = true;
      bgAudio.volume = 0.6;
    } else {
      bgAudio = null;
    }

    // Sound đúng / sai
    if (settings.sound_effects) {
      correctAudio = new Audio("./assets/audio/correct.mp3");
      wrongAudio = new Audio("./assets/audio/wrong.mp3");
    } else {
      correctAudio = null;
      wrongAudio = null;
    }
  }

  function startBackgroundMusic() {
    if (bgAudio) {
      bgAudio.play().catch(() => {
        // một số trình duyệt có thể chặn autoplay, bỏ qua lỗi
      });
    }
  }

  function stopBackgroundMusic() {
    if (bgAudio) {
      bgAudio.pause();
      bgAudio.currentTime = 0;
    }
  }

  function updateAvatarFromSettings(settings) {
    const img = document.getElementById("userAvatar");
    if (!img) return;

    // Chuẩn hóa key avatar (hỗ trợ cả "avatar1", "avatar1.png", "Avatar 1", ...)
    let avatarKey = (settings.avatar || "avatar1").toString().toLowerCase().trim();

    if (avatarKey === "avatar 1") avatarKey = "avatar1";
    if (avatarKey === "avatar 2") avatarKey = "avatar2";
    if (avatarKey === "avatar 3") avatarKey = "avatar3";

    if (avatarKey === "avatar1.png") avatarKey = "avatar1";
    if (avatarKey === "avatar2.png") avatarKey = "avatar2";
    if (avatarKey === "avatar3.png") avatarKey = "avatar3";

    let src = "./assets/avatars/avatar1.png";
    if (avatarKey === "avatar2") src = "./assets/avatars/avatar2.png";
    else if (avatarKey === "avatar3") src = "./assets/avatars/avatar3.png";
    // nếu sau này có avatar4, avatar5 thì thêm ở đây

    img.src = src;
    img.style.display = "block";
  }

  // ==================== HIỂN THỊ CÂU HỎI ====================
  function renderQuestions() {
    quizContainer.innerHTML = "";

    quizQuestions.forEach((q, index) => {
      const qDiv = document.createElement("div");
      qDiv.className = "quiz-question";

      const title = document.createElement("p");
      title.textContent = `${index + 1}. ${q.content}`;
      qDiv.appendChild(title);

      const groupName = `q-${index}`;

      if (q.type === "true_false") {
        ["true", "false"].forEach((val) => {
          const label = document.createElement("label");
          label.className = "quiz-option";

          const input = document.createElement("input");
          input.type = "radio";
          input.name = groupName;
          input.value = val;

          const span = document.createElement("span");
          span.textContent = val === "true" ? "Đúng" : "Sai";

          label.appendChild(input);
          label.appendChild(span);

          qDiv.appendChild(label);
        });
      } else {
        (q.options || []).forEach((optText, idx) => {
          const labelChar = ["A", "B", "C", "D"][idx];

          const label = document.createElement("label");
          label.className = "quiz-option";

          const input = document.createElement("input");
          input.type = "radio";
          input.name = groupName;
          input.value = labelChar;

          const span = document.createElement("span");
          span.textContent = `${labelChar}. ${optText}`;

          label.appendChild(input);
          label.appendChild(span);

          qDiv.appendChild(label);
        });
      }

      quizContainer.appendChild(qDiv);
    });
  }

  // ==================== NỘP BÀI ====================
  async function submitQuiz() {
    resultEl.textContent = "";

    const answersPayload = quizQuestions.map((q, index) => {
      const groupName = `q-${index}`;
      const checked = document.querySelector(
        `input[name="${groupName}"]:checked`
      );

      return {
        question_id: q._id,
        user_answer: checked ? checked.value : undefined,
      };
    });

    try {
      const res = await fetch(`${API_BASE_URL}/api/quiz/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers: answersPayload }),
      });

      const data = await res.json();

      if (!res.ok) {
        resultEl.textContent = data.message || "Nộp bài thất bại";
        return;
      }

      const correct = data.result.correct_count;
      const total = data.result.total_questions;
      const score = data.result.score;

      resultEl.textContent =
        `Kết quả: đúng ${correct}/${total} câu, điểm: ${score}/10`;

      if (totalTimerInterval) clearInterval(totalTimerInterval);

      // Dừng nhạc nền
      stopBackgroundMusic();

      // Phát sound đúng / sai nếu user bật sound_effects
      if (userSettings && userSettings.sound_effects) {
        const percent = total > 0 ? correct / total : 0;
        if (percent >= 0.6 && correctAudio) {
          correctAudio.play().catch(() => {});
        } else if (percent < 0.6 && wrongAudio) {
          wrongAudio.play().catch(() => {});
        }
      }
    } catch (err) {
      console.error(err);
      resultEl.textContent = "Error connecting to server";
    }
  }

  // ==================== TIMER TỔNG (DÙNG SETTINGS CỦA ADMIN) ====================
  async function startTotalTimer() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/admin-default`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const settings = await res.json();
      if (!res.ok) return;

      let totalSeconds = Number(settings.timer_total);

      if (!totalSeconds || totalSeconds <= 0) {
        timerEl.textContent = "";
        return;
      }

      function update() {
        const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
        const s = String(totalSeconds % 60).padStart(2, "0");

        timerEl.textContent = `Thời gian còn lại: ${m}:${s}`;

        totalSeconds--;

        if (totalSeconds < 0) {
          clearInterval(totalTimerInterval);
          submitQuiz();
        }
      }

      update();
      totalTimerInterval = setInterval(update, 1000);
    } catch (err) {
      console.error(err);
    }
  }

  // ==================== SỰ KIỆN NÚT NỘP ====================
  if (submitBtn) {
    submitBtn.addEventListener("click", submitQuiz);
  }

  // ==================== BẮT ĐẦU ====================
  loadQuiz();
});
