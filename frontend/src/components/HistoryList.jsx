import React from 'react';

function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function HistoryList({ items, activeId, onView, onDelete, loading }) {
  return (
    <section className="card no-print">
      <h2>Saved History</h2>
      <p className="muted">Only your own assessments are visible here.</p>

      {loading ? (
        <p className="muted">Loading history...</p>
      ) : items.length === 0 ? (
        <p className="empty-state">No saved assessments yet. Submit the form above to see your first recommendation.</p>
      ) : (
        <div className="table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Model</th>
                <th>Users / Storage</th>
                <th>Budget</th>
                <th>Estimated Cost</th>
                <th>Saved On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const recCost = item.costs?.[item.recommended_model];
                return (
                  <tr
                    key={item.id}
                    className={item.id === activeId ? 'row-selected' : ''}
                  >
                    <td><strong>{item.project_name}</strong></td>
                    <td>
                      <span className="mini-badge">{item.recommended_model}</span>
                    </td>
                    <td>
                      {item.expected_users} / {item.storage_gb} GB
                    </td>
                    <td>INR {item.monthly_budget}</td>
                    <td>
                      {recCost ? (
                        <span className={recCost.over_budget ? 'text-danger' : 'text-ok'}>
                          INR {recCost.total}
                          {recCost.over_budget ? ' (over)' : ''}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="date-cell">{formatDate(item.created_at)}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => onView(item.id)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-xs"
                        onClick={() => onDelete(item.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default HistoryList;
