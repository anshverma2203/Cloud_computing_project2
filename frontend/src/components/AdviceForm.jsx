import React, { useState } from 'react';

const initialForm = {
  project_name: '',
  expected_users: '',
  storage_gb: '',
  monthly_budget: '',
  server_control: 'some',
  cloud_skill: 'medium',
  custom_code: 'yes',
};

function AdviceForm({ onSubmit, loading }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleReset() {
    setForm(initialForm);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const users = Number(form.expected_users);
    const storage = Number(form.storage_gb);
    const budget = Number(form.monthly_budget);

    if (!form.project_name.trim()) {
      setError('Please enter a project name.');
      return;
    }
    if (form.expected_users === '' || !Number.isInteger(users) || users < 1) {
      setError('Expected users must be a whole number of at least 1.');
      return;
    }
    if (form.storage_gb === '' || !Number.isFinite(storage) || storage < 0) {
      setError('Storage (GB) must be 0 or greater.');
      return;
    }
    if (form.monthly_budget === '' || !Number.isFinite(budget) || budget < 0) {
      setError('Monthly budget (INR) must be 0 or greater.');
      return;
    }

    const ok = await onSubmit({
      project_name: form.project_name.trim(),
      expected_users: users,
      storage_gb: storage,
      monthly_budget: budget,
      server_control: form.server_control,
      cloud_skill: form.cloud_skill,
      custom_code: form.custom_code,
    });

    if (ok) {
      setForm(initialForm);
    }
  }

  return (
    <section className="card no-print">
      <h2>New Project Assessment</h2>
      <p className="muted">Fill in the details below to compare IaaS, PaaS, and SaaS for your app.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="project_name">Project Name</label>
            <input
              id="project_name"
              name="project_name"
              type="text"
              value={form.project_name}
              onChange={handleChange}
              placeholder="e.g. Campus Event Portal"
            />
          </div>

          <div className="field">
            <label htmlFor="expected_users">Expected Users</label>
            <input
              id="expected_users"
              name="expected_users"
              type="number"
              min="1"
              step="1"
              value={form.expected_users}
              onChange={handleChange}
              placeholder="e.g. 500"
            />
          </div>

          <div className="field">
            <label htmlFor="storage_gb">Storage Needed (GB)</label>
            <input
              id="storage_gb"
              name="storage_gb"
              type="number"
              min="0"
              step="0.5"
              value={form.storage_gb}
              onChange={handleChange}
              placeholder="e.g. 50"
            />
          </div>

          <div className="field">
            <label htmlFor="monthly_budget">Monthly Budget (INR)</label>
            <input
              id="monthly_budget"
              name="monthly_budget"
              type="number"
              min="0"
              step="10"
              value={form.monthly_budget}
              onChange={handleChange}
              placeholder="e.g. 2000"
            />
          </div>

          <div className="field">
            <label htmlFor="custom_code">Custom Code Needed?</label>
            <select
              id="custom_code"
              name="custom_code"
              value={form.custom_code}
              onChange={handleChange}
            >
              <option value="yes">Yes - we will build custom code</option>
              <option value="no">No - a ready-made tool is enough</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="server_control">Server Control Needed</label>
            <select
              id="server_control"
              name="server_control"
              value={form.server_control}
              onChange={handleChange}
            >
              <option value="none">None</option>
              <option value="some">Some</option>
              <option value="full">Full</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="cloud_skill">Team Cloud Skill</label>
            <select
              id="cloud_skill"
              name="cloud_skill"
              value={form.cloud_skill}
              onChange={handleChange}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Calculating...' : 'Get Recommendation'}
          </button>
          <button type="button" className="btn btn-outline" onClick={handleReset} disabled={loading}>
            Clear
          </button>
        </div>
      </form>
    </section>
  );
}

export default AdviceForm;
