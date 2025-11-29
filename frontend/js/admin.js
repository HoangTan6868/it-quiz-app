document.addEventListener('DOMContentLoaded', () => {
  requireAuth();
  const user = getUserInfo();
  if (!user || user.role !== 'admin') {
    window.location.href = './quiz.html';
    return;
  }

  const token = getToken();
  const msgEl = document.getElementById('adminMessage');
  const qType = document.getElementById('qType');
  const mcOptionsDiv = document.getElementById('mcOptions');
  const tfOptionDiv = document.getElementById('tfOption');

  qType.addEventListener('change', () => {
    if (qType.value === 'multiple_choice') {
      mcOptionsDiv.style.display = 'block';
      tfOptionDiv.style.display = 'none';
    } else {
      mcOptionsDiv.style.display = 'none';
      tfOptionDiv.style.display = 'block';
    }
  });

  async function loadQuestions() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/questions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        msgEl.textContent = data.message || 'Không tải được câu hỏi';
        return;
      }
      renderQuestions(data);
    } catch (err) {
      msgEl.textContent = 'Error connecting to server';
    }
  }

  function renderQuestions(questions) {
    const list = document.getElementById('questionsList');
    list.innerHTML = '';
    questions.forEach(q => {
      const div = document.createElement('div');
      div.style.padding = '8px 0';
      div.style.borderBottom = '1px solid #e5e7eb';
      div.innerHTML = `<strong>${q.content}</strong> <br/>
        <small>Loại: ${q.type}, Đúng: ${q.correct_answer}</small>
        <button data-id="${q._id}" class="deleteBtn" style="margin-left:8px;">Xóa</button>`;
      list.appendChild(div);
    });

    document.querySelectorAll('.deleteBtn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('Xóa câu hỏi này?')) return;
        try {
          const res = await fetch(`${API_BASE_URL}/api/questions/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (!res.ok) {
            msgEl.textContent = data.message || 'Xóa thất bại';
            return;
          }
          msgEl.textContent = 'Đã xóa câu hỏi';
          loadQuestions();
        } catch (err) {
          msgEl.textContent = 'Error connecting to server';
        }
      });
    });
  }

  const form = document.getElementById('questionForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgEl.textContent = '';

    const payload = {
      content: document.getElementById('qContent').value.trim(),
      type: qType.value
    };

    if (payload.type === 'multiple_choice') {
      payload.options = [
        document.getElementById('optA').value.trim(),
        document.getElementById('optB').value.trim(),
        document.getElementById('optC').value.trim(),
        document.getElementById('optD').value.trim()
      ];
      payload.correct_answer = document.getElementById('correctOption').value;
    } else {
      payload.correct_answer = document.getElementById('correctTF').value === 'true';
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        msgEl.textContent = data.message || 'Thêm câu hỏi thất bại';
        return;
      }
      msgEl.style.color = '#16a34a';
      msgEl.textContent = 'Đã thêm câu hỏi';
      form.reset();
      loadQuestions();
    } catch (err) {
      msgEl.textContent = 'Error connecting to server';
    }
  });

  loadQuestions();
});
