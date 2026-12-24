// Standalone browser fallback used when no backend API URL is configured (e.g. GitHub Pages).
// Mirrors the exact rules and pricing formula from backend/config.js and backend/utils/advisor.js.

const USERS_KEY = 'cloudwise_demo_users';
const ADVICE_KEY = 'cloudwise_demo_advice';

const PRICING = {
  IaaS: { base: 800, per_user: 0.5, per_gb: 5 },
  PaaS: { base: 500, per_user: 1, per_gb: 8 },
  SaaS: { base: 0, per_user: 15, per_gb: 2 },
};

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(`cloudwise:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function pickModel(input) {
  const { server_control, cloud_skill, custom_code } = input;

  if (custom_code === 'no') {
    return {
      model: 'SaaS',
      reasons: [
        'You do not need custom application code, so ready-to-use SaaS software saves development time.',
        'The vendor manages hosting, updates, backups, and security for you.',
        'You can start using the tool quickly with minimal cloud administration.',
      ],
    };
  }

  if (server_control === 'full') {
    return {
      model: 'IaaS',
      reasons: [
        'You need full control over the server, operating system, and network settings.',
        'IaaS gives you raw virtual machines and storage that you can configure freely.',
        'It is well suited for custom deployments that cannot run inside managed platform limits.',
      ],
    };
  }

  if (server_control === 'some' && cloud_skill === 'high') {
    return {
      model: 'IaaS',
      reasons: [
        'Your team wants some server-level control and already has high cloud skills.',
        'With experienced engineers, IaaS lets you tune performance and manage infrastructure directly.',
        'It offers more flexibility than PaaS without risking misconfiguration.',
      ],
    };
  }

  return {
    model: 'PaaS',
    reasons: [
      'You need custom code, so a ready-made SaaS product will not cover your requirements.',
      'You do not require full low-level server access or a dedicated ops team.',
      'PaaS lets you deploy code quickly while the provider handles servers, OS patches, and scaling.',
    ],
  };
}

function calculateCosts(expectedUsers, storageGb, monthlyBudget) {
  const result = {};
  for (const model of Object.keys(PRICING)) {
    const rate = PRICING[model];
    const base = rate.base;
    const userCost = round2(expectedUsers * rate.per_user);
    const storageCost = round2(storageGb * rate.per_gb);
    const total = round2(base + userCost + storageCost);

    result[model] = {
      base,
      user_cost: userCost,
      storage_cost: storageCost,
      total,
      over_budget: total > monthlyBudget,
      budget_diff: round2(total - monthlyBudget),
    };
  }
  return result;
}

export async function localSignup({ name, email, password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (cleanName.length < 2) throw new Error('Name must be at least 2 characters.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const users = readList(USERS_KEY);
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const newUser = {
    id: users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1,
    name: cleanName,
    email: cleanEmail,
    password_hash: await hashPassword(password),
    created_at: new Date().toISOString(),
  };
  users.push(newUser);
  writeList(USERS_KEY, users);

  const safeUser = { id: newUser.id, name: newUser.name, email: newUser.email };
  return { token: `local:${newUser.id}`, user: safeUser };
}

export async function localLogin({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const users = readList(USERS_KEY);
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) throw new Error('Invalid email or password.');

  const hash = await hashPassword(password || '');
  if (hash !== user.password_hash) throw new Error('Invalid email or password.');

  const safeUser = { id: user.id, name: user.name, email: user.email };
  return { token: `local:${user.id}`, user: safeUser };
}

function getLocalUserId(token) {
  if (!token || !token.startsWith('local:')) {
    throw new Error('Please log in to continue.');
  }
  const id = Number(token.slice(6));
  if (!Number.isInteger(id) || id < 1) {
    throw new Error('Session expired or invalid. Please log in again.');
  }
  return id;
}

export function localSubmitAdvice(payload, token) {
  const userId = getLocalUserId(token);
  const project_name = (payload.project_name || '').trim();
  const expected_users = Number(payload.expected_users);
  const storage_gb = Number(payload.storage_gb);
  const monthly_budget = Number(payload.monthly_budget);

  if (!project_name) throw new Error('Project name is required.');
  if (!Number.isInteger(expected_users) || expected_users < 1) {
    throw new Error('Expected users must be a whole number of at least 1.');
  }
  if (!Number.isFinite(storage_gb) || storage_gb < 0) {
    throw new Error('Storage (GB) must be 0 or greater.');
  }
  if (!Number.isFinite(monthly_budget) || monthly_budget < 0) {
    throw new Error('Monthly budget (INR) must be 0 or greater.');
  }

  const { model, reasons } = pickModel(payload);
  const costs = calculateCosts(expected_users, storage_gb, monthly_budget);

  if (costs[model].over_budget) {
    reasons.push(
      `Note: Estimated ${model} cost (INR ${costs[model].total}) is above your budget of INR ${monthly_budget}.`
    );
  } else {
    reasons.push(
      `Estimated ${model} cost (INR ${costs[model].total}) fits within your budget of INR ${monthly_budget}.`
    );
  }

  const list = readList(ADVICE_KEY);
  const record = {
    id: list.length ? Math.max(...list.map((a) => a.id)) + 1 : 1,
    user_id: userId,
    project_name,
    expected_users,
    storage_gb,
    monthly_budget,
    server_control: payload.server_control,
    cloud_skill: payload.cloud_skill,
    custom_code: payload.custom_code,
    recommended_model: model,
    reasons,
    costs,
    created_at: new Date().toISOString(),
  };

  list.unshift(record);
  writeList(ADVICE_KEY, list);
  return record;
}

export function localFetchHistory(token) {
  const userId = getLocalUserId(token);
  return readList(ADVICE_KEY)
    .filter((item) => item.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function localFetchAdviceById(id, token) {
  const userId = getLocalUserId(token);
  const record = readList(ADVICE_KEY).find(
    (item) => item.id === Number(id) && item.user_id === userId
  );
  if (!record) throw new Error('Record not found.');
  return record;
}

export function localDeleteAdvice(id, token) {
  const userId = getLocalUserId(token);
  const list = readList(ADVICE_KEY);
  const next = list.filter((item) => !(item.id === Number(id) && item.user_id === userId));
  if (next.length === list.length) throw new Error('Record not found.');
  writeList(ADVICE_KEY, next);
  return { message: 'Record deleted.', id: Number(id) };
}
