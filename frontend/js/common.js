const API_BASE_URL = 'http://localhost:5000';

function getToken() {
  return localStorage.getItem('token');
}

function getUserInfo() {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function requireAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = './index.html';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const logoutLink = document.getElementById('logoutLink');
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      clearAuth();
      window.location.href = './index.html';
    });
  }

  const adminLink = document.getElementById('adminLink');
  if (adminLink) {
    const user = getUserInfo();
    if (user && user.role === 'admin') {
      adminLink.style.display = 'inline';
    } else {
      // hide admin link if not admin
      adminLink.style.display = 'none';
    }
  }
});
