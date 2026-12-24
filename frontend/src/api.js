import {
  localDeleteAdvice,
  localFetchAdviceById,
  localFetchHistory,
  localLogin,
  localSignup,
  localSubmitAdvice,
} from './localAdvisor';

// When VITE_STANDALONE is 'true' (GitHub Pages build), browser localStorage is used directly.
// Otherwise requests go to the Express backend at VITE_API_URL (default: http://localhost:5000).
const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export const IS_STANDALONE_MODE = import.meta.env.VITE_STANDALONE === 'true';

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
  if (IS_STANDALONE_MODE) return localSignup(payload);
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload) {
  if (IS_STANDALONE_MODE) return localLogin(payload);
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function submitAdvice(payload) {
  if (IS_STANDALONE_MODE) return Promise.resolve(localSubmitAdvice(payload, getToken()));
  return request('/api/advice', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchHistory() {
  if (IS_STANDALONE_MODE) return Promise.resolve(localFetchHistory(getToken()));
  return request('/api/advice');
}

export function fetchAdviceById(id) {
  if (IS_STANDALONE_MODE) return Promise.resolve(localFetchAdviceById(id, getToken()));
  return request(`/api/advice/${id}`);
}

export function deleteAdvice(id) {
  if (IS_STANDALONE_MODE) return Promise.resolve(localDeleteAdvice(id, getToken()));
  return request(`/api/advice/${id}`, {
    method: 'DELETE',
  });
}
