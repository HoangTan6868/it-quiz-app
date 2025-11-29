document.addEventListener('DOMContentLoaded', () => {
  requireAuth();

  const token = getToken();
  const msgEl = document.getElementById('settingsMessage');

  const questionCountInput = document.getElementById('questionCount');
  const timerTotalInput = document.getElementById('timerTotal');

  let currentRole = 'user'; // mặc định
  let totalQuestionsGlobal = 0; // tổng số câu hỏi hiện có trong DB

  // ==================== LẤY ROLE HIỆN TẠI ====================
  async function fetchCurrentUserRole() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.role) {
        currentRole = data.role; // 'admin' hoặc 'user'
      }
    } catch (err) {
      console.error('Fetch role error:', err);
      currentRole = 'user';
    }

    // Admin: được chỉnh hai ô
    // User: bị khóa hai ô
    if (currentRole === 'admin') {
      if (questionCountInput) questionCountInput.disabled = false;
      if (timerTotalInput) timerTotalInput.disabled = false;
    } else {
      if (questionCountInput) questionCountInput.disabled = true;
      if (timerTotalInput) timerTotalInput.disabled = true;
    }
  }

  // ==================== LOAD SETTINGS ====================
  async function loadSettings() {
    try {
      // 1. Settings cá nhân (music, sound, avatar,...)
      const resMe = await fetch(`${API_BASE_URL}/api/settings/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const mySettings = await resMe.json();

      if (!resMe.ok) {
        msgEl.textContent = mySettings.message || 'Không tải được settings';
        return;
      }

      // 2. Settings của admin (question_count & timer_total dùng chung cho mọi user)
      const resAdmin = await fetch(`${API_BASE_URL}/api/settings/admin-default`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const adminSettings = await resAdmin.json();

      // 3. Tổng số câu hỏi hiện có để giới hạn min/max
      try {
        const resCount = await fetch(`${API_BASE_URL}/api/questions/count`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const countData = await resCount.json();
        if (resCount.ok) {
          totalQuestionsGlobal = Number(countData.totalQuestions || 0);
        } else {
          totalQuestionsGlobal = 0;
        }
      } catch (errCount) {
        console.error('Get questions count error:', errCount);
        totalQuestionsGlobal = 0;
      }

      // Thiết lập min/max và chặn không cho gõ vượt quá số câu hỏi hiện có
      if (questionCountInput) {
        const min = 1;
        if (totalQuestionsGlobal > 0) {
          questionCountInput.max = totalQuestionsGlobal;
        } else {
          questionCountInput.removeAttribute('max');
        }
        questionCountInput.min = min;

        // Khi gõ, tự động ép giá trị vào [1..totalQuestionsGlobal]
        questionCountInput.addEventListener('input', () => {
          let max = Number(questionCountInput.max || totalQuestionsGlobal || 1);
          let value = parseInt(questionCountInput.value, 10);

          if (isNaN(value) || value < min) value = min;
          if (max > 0 && value > max) value = max;

          questionCountInput.value = value;
        });
      }

      // ===== Gán các giá trị dùng chung (từ admin) =====
      let qc = Number(adminSettings.question_count || 0);
      if (!Number.isFinite(qc) || qc <= 0) qc = totalQuestionsGlobal || 5;
      if (totalQuestionsGlobal > 0 && qc > totalQuestionsGlobal) {
        qc = totalQuestionsGlobal;
      }

      let tt = Number(adminSettings.timer_total || 0);
      if (!Number.isFinite(tt) || tt <= 0) tt = 300;

      // ===== Settings cá nhân: background music / sound / timer per question / avatar =====
      document.getElementById('bgMusic').checked = !!mySettings.bg_music;
      document.getElementById('soundEffects').checked = !!mySettings.sound_effects;
      document.getElementById('timerPerQuestion').checked = !!mySettings.timer_per_question;
      document.getElementById('avatarSelect').value = mySettings.avatar || 'avatar1';

      if (questionCountInput) questionCountInput.value = qc;
      if (timerTotalInput) timerTotalInput.value = tt;
    } catch (err) {
      console.error(err);
      msgEl.textContent = 'Error connecting to server';
    }
  }

  // ==================== SUBMIT SETTINGS ====================
  const form = document.getElementById('settingsForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgEl.textContent = '';

    // Admin chỉnh 2 ô này → lưu vào chính settings của admin
    // User thường: hai ô disabled nên value vẫn là của admin, mình vẫn gửi để không bị mất
    let qcVal = Number(questionCountInput.value || 0);
    let ttVal = Number(timerTotalInput.value || 0);

    // Ép số câu hỏi vào [1..totalQuestionsGlobal] nếu có thông tin
    if (!Number.isFinite(qcVal) || qcVal <= 0) {
      qcVal = totalQuestionsGlobal || 1;
    }
    if (totalQuestionsGlobal > 0 && qcVal > totalQuestionsGlobal) {
      qcVal = totalQuestionsGlobal;
    }

    // Thời gian tổng: nếu nhập linh tinh thì dùng mặc định 300s
    if (!Number.isFinite(ttVal) || ttVal <= 0) {
      ttVal = 300;
    }

    // Cập nhật lại giao diện cho khớp (phòng trường hợp admin nhập số > max)
    if (questionCountInput) questionCountInput.value = qcVal;
    if (timerTotalInput) timerTotalInput.value = ttVal;

    const payloadForMe = {
      bg_music: document.getElementById('bgMusic').checked,
      sound_effects: document.getElementById('soundEffects').checked,
      timer_per_question: document.getElementById('timerPerQuestion').checked,
      avatar: document.getElementById('avatarSelect').value
    };

    // Nếu là admin, lưu luôn số câu hỏi + thời gian tổng vào settings của admin
    if (currentRole === 'admin') {
      payloadForMe.question_count = qcVal;
      payloadForMe.timer_total = ttVal;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/settings/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payloadForMe)
      });
      const data = await res.json();

      if (!res.ok) {
        msgEl.textContent = data.message || 'Lưu thất bại';
        return;
      }

      msgEl.style.color = '#16a34a';
      msgEl.textContent = (currentRole === 'admin')
        ? 'Admin đã lưu settings chung cho tất cả user.'
        : 'Đã lưu settings cá nhân (nhạc, âm thanh, avatar).';
    } catch (err) {
      console.error(err);
      msgEl.textContent = 'Error connecting to server';
    }
  });

  // ==================== KHỞI ĐỘNG ====================
  (async () => {
    await fetchCurrentUserRole(); // xác định admin / user → enable/disable input
    await loadSettings();        // load giá trị hiển thị & giới hạn min/max
  })();
});
