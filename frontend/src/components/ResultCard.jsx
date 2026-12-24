import React from 'react';

const MODEL_ORDER = ['IaaS', 'PaaS', 'SaaS'];

function formatInr(amount) {
  return `INR ${Number(amount).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function ResultCard({ record }) {
  if (!record) return null;

  const maxCost = Math.max(
    record.monthly_budget || 0,
    ...MODEL_ORDER.map((m) => record.costs[m]?.total || 0),
    1
  );

  function handleExportPdf() {
    window.print();
  }

  return (
    <section className="card result-card">
      <div className="result-header">
        <div>
          <p className="label-small">Recommendation for</p>
          <h2>{record.project_name}</h2>
          <p className="muted">
            {record.expected_users} users &middot; {record.storage_gb} GB storage &middot; Budget:{' '}
            {formatInr(record.monthly_budget)}/month &middot; Control: {record.server_control} &middot;
            Skill: {record.cloud_skill} &middot; Custom code: {record.custom_code}
          </p>
        </div>
        <div className="result-badge-area">
          <span className="model-badge">{record.recommended_model}</span>
          <button type="button" className="btn btn-outline btn-sm no-print" onClick={handleExportPdf}>
            Export PDF
          </button>
        </div>
      </div>

      <div className="reasons-box">
        <h3>Why {record.recommended_model}?</h3>
        <ul>
          {record.reasons.map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      </div>

      <h3>Estimated Monthly Cost Comparison</h3>
      <p className="estimate-note">
        These numbers are illustrative estimates calculated using the CloudWise formula, not actual cloud provider billing rates.
      </p>

      <div className="table-wrap">
        <table className="cost-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>Base</th>
              <th>Users Cost</th>
              <th>Storage Cost</th>
              <th>Total / month</th>
              <th>Budget Status</th>
            </tr>
          </thead>
          <tbody>
            {MODEL_ORDER.map((model) => {
              const cost = record.costs[model];
              const isRecommended = model === record.recommended_model;
              return (
                <tr key={model} className={isRecommended ? 'row-recommended' : ''}>
                  <td>
                    <strong>{model}</strong>
                    {isRecommended && <span className="tag-rec">Recommended</span>}
                  </td>
                  <td>{formatInr(cost.base)}</td>
                  <td>{formatInr(cost.user_cost)}</td>
                  <td>{formatInr(cost.storage_cost)}</td>
                  <td><strong>{formatInr(cost.total)}</strong></td>
                  <td>
                    {cost.over_budget ? (
                      <span className="status-pill over">
                        Over by {formatInr(cost.budget_diff)}
                      </span>
                    ) : (
                      <span className="status-pill ok">Within budget</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="chart-box">
        <h4>Cost Chart (Estimated INR / month)</h4>
        {MODEL_ORDER.map((model) => {
          const cost = record.costs[model];
          const widthPct = Math.max(2, Math.round((cost.total / maxCost) * 100));
          const barClass = cost.over_budget
            ? 'bar-fill bar-over'
            : model === record.recommended_model
            ? 'bar-fill bar-rec'
            : 'bar-fill';
          return (
            <div className="chart-row" key={model}>
              <span className="chart-label">{model}</span>
              <div className="bar-track">
                <div className={barClass} style={{ width: `${widthPct}%` }} />
              </div>
              <span className="chart-value">{formatInr(cost.total)}</span>
            </div>
          );
        })}
        <p className="chart-caption">
          Your budget: {formatInr(record.monthly_budget)} / month. Red bars exceed the budget.
        </p>
      </div>
    </section>
  );
}

export default ResultCard;
