// Xử lý login / register / forgot / reset
document.addEventListener('DOMContentLoaded', () => {
  // =============== LOGIN ===============
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value.trim();
      const msgEl = document.getElementById('loginMessage');
      msgEl.textContent = '';
      msgEl.style.color = 'red';

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok) {
          msgEl.textContent = data.message || 'Login failed';
          return;
        }
        // lưu token + user (hàm này nằm trong common.js)
        saveAuth(data.token, data.user);

        // điều hướng theo role
        if (data.user.role === 'admin') {
          window.location.href = './admin.html';
        } else {
          window.location.href = './quiz.html';
        }
      } catch (err) {
        console.error(err);
        msgEl.textContent = 'Error connecting to server';
      }
    });
  }

  // =============== REGISTER ===============
  const regForm = document.getElementById('registerForm');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('regUsername').value.trim();
      const password = document.getElementById('regPassword').value.trim();
      const confirmPassword = document.getElementById('regConfirm').value.trim();
      const msgEl = document.getElementById('registerMessage');
      msgEl.textContent = '';
      msgEl.style.color = 'red';

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password, confirmPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          msgEl.textContent = data.message || 'Register failed';
          return;
        }
        msgEl.style.color = '#16a34a';
        msgEl.textContent = 'Đăng ký thành công, hãy đăng nhập.';
      } catch (err) {
        console.error(err);
        msgEl.textContent = 'Error connecting to server';
      }
    });
  }

  // =============== FORGOT PASSWORD ===============
  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('forgotUsername').value.trim();
      const msgEl = document.getElementById('forgotMessage');
      msgEl.textContent = '';
      msgEl.style.color = 'red';

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username })
        });
        const data = await res.json();

        // demo: server trả về cả token
        msgEl.style.color = '#16a34a';
        msgEl.textContent =
          `Thông báo: ${data.message || ''}  Token (demo): ${data.token || ''}`;
      } catch (err) {
        console.error(err);
        msgEl.textContent = 'Error connecting to server';
      }
    });
  }

  // =============== RESET PASSWORD ===============
  const resetForm = document.getElementById('resetForm');
  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('resetToken').value.trim();
      const newPassword = document.getElementById('resetNewPassword').value.trim();
      const confirmPassword = document.getElementById('resetConfirmPassword').value.trim();
      const msgEl = document.getElementById('resetMessage');
      const backWrapper = document.getElementById('backToLoginWrapper');

      msgEl.textContent = '';
      msgEl.style.color = 'red';
      if (backWrapper) backWrapper.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, newPassword, confirmPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          msgEl.textContent = data.message || 'Reset failed';
          return;
        }
        msgEl.style.color = '#16a34a';
        msgEl.textContent = 'Đổi mật khẩu thành công, hãy quay lại trang đăng nhập.';

        // 👉 hiện nút / link quay lại đăng nhập nếu có trong HTML
        if (backWrapper) {
          backWrapper.style.display = 'block';
        }
      } catch (err) {
        console.error(err);
        msgEl.textContent = 'Error connecting to server';
      }
    });
  }
});
