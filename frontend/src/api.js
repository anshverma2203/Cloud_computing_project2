const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem('cloudwise_token');
}

export function getSavedUser() {
  try {
    const raw = localStorage.getItem('cloudwise_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuth(token, user) {
  localStorage.setItem('cloudwise_token', token);
  localStorage.setItem('cloudwise_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('cloudwise_token');
  localStorage.removeItem('cloudwise_user');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Could not reach the server. Make sure the backend is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error((data && data.error) || `Request failed (${response.status})`);
  }

  return data;
}

export function signup(payload) {
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function submitAdvice(payload) {
  return request('/api/advice', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchHistory() {
  return request('/api/advice');
}

export function fetchAdviceById(id) {
  return request(`/api/advice/${id}`);
}

export function deleteAdvice(id) {
  return request(`/api/advice/${id}`, {
    method: 'DELETE',
  });
}
