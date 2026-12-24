const express = require('express');
const {
  ALLOWED_SERVER_CONTROL,
  ALLOWED_CLOUD_SKILL,
  ALLOWED_CUSTOM_CODE,
} = require('../config');
const {
  createAdviceRecord,
  getAdviceByUser,
  getAdviceByIdForUser,
  deleteAdviceByIdForUser,
} = require('../db');
const { requireAuth } = require('../middleware/auth');
const { generateAdvice } = require('../utils/advisor');

const router = express.Router();

// Every advice route requires a logged-in user
router.use(requireAuth);

function validateAdviceInput(body) {
  const project_name = (body.project_name || '').trim();
  const expected_users = Number(body.expected_users);
  const storage_gb = Number(body.storage_gb);
  const monthly_budget = Number(body.monthly_budget);
  const server_control = (body.server_control || '').toLowerCase();
  const cloud_skill = (body.cloud_skill || '').toLowerCase();
  const custom_code = (body.custom_code || '').toLowerCase();

  if (!project_name) {
    return { error: 'Project name is required.' };
  }
  if (project_name.length > 150) {
    return { error: 'Project name must be 150 characters or fewer.' };
  }
  if (!Number.isInteger(expected_users) || expected_users < 1) {
    return { error: 'Expected users must be a whole number of at least 1.' };
  }
  if (!Number.isFinite(storage_gb) || storage_gb < 0) {
    return { error: 'Storage (GB) must be 0 or greater.' };
  }
  if (!Number.isFinite(monthly_budget) || monthly_budget < 0) {
    return { error: 'Monthly budget (INR) must be 0 or greater.' };
  }
  if (!ALLOWED_SERVER_CONTROL.includes(server_control)) {
    return { error: 'Server control must be none, some, or full.' };
  }
  if (!ALLOWED_CLOUD_SKILL.includes(cloud_skill)) {
    return { error: 'Team cloud skill must be low, medium, or high.' };
  }
  if (!ALLOWED_CUSTOM_CODE.includes(custom_code)) {
    return { error: 'Custom code needed must be yes or no.' };
  }

  return {
    data: {
      project_name,
      expected_users,
      storage_gb,
      monthly_budget,
      server_control,
      cloud_skill,
      custom_code,
    },
  };
}

// POST /api/advice - compute recommendation, save it for current user, return it
router.post('/', async (req, res) => {
  try {
    const check = validateAdviceInput(req.body || {});
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }

    const advice = generateAdvice(check.data);
    const saved = await createAdviceRecord({
      user_id: req.user.id,
      ...check.data,
      ...advice,
    });

    return res.status(201).json(saved);
  } catch (err) {
    console.error('Create advice error:', err.message);
    return res.status(500).json({ error: 'Could not save recommendation.' });
  }
});

// GET /api/advice - list only the logged-in user's saved records
router.get('/', async (req, res) => {
  try {
    const items = await getAdviceByUser(req.user.id);
    return res.json(items);
  } catch (err) {
    console.error('List advice error:', err.message);
    return res.status(500).json({ error: 'Could not load your history.' });
  }
});

// GET /api/advice/:id - view one record (owner only)
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid record ID.' });
    }

    const item = await getAdviceByIdForUser(id, req.user.id);
    if (!item) {
      return res.status(404).json({ error: 'Record not found.' });
    }

    return res.json(item);
  } catch (err) {
    console.error('Get advice error:', err.message);
    return res.status(500).json({ error: 'Could not load record.' });
  }
});

// DELETE /api/advice/:id - delete one record (owner only)
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid record ID.' });
    }

    const deleted = await deleteAdviceByIdForUser(id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Record not found.' });
    }

    return res.json({ message: 'Record deleted.', id });
  } catch (err) {
    console.error('Delete advice error:', err.message);
    return res.status(500).json({ error: 'Could not delete record.' });
  }
});

module.exports = router;
