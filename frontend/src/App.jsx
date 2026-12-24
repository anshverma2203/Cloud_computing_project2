import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import AuthForm from './components/AuthForm';
import AdviceForm from './components/AdviceForm';
import ResultCard from './components/ResultCard';
import HistoryList from './components/HistoryList';
import {
  clearAuth,
  deleteAdvice,
  fetchAdviceById,
  fetchHistory,
  getSavedUser,
  getToken,
  IS_STANDALONE_MODE,
  saveAuth,
  submitAdvice,
} from './api';

function App() {
  const [user, setUser] = useState(() => (getToken() ? getSavedUser() : null));
  const [history, setHistory] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    if (user) {
      loadHistory();
    } else {
      setHistory([]);
      setSelectedRecord(null);
    }
  }, [user]);

  async function loadHistory() {
    setLoadingHistory(true);
    setPageError('');
    try {
      const data = await fetchHistory();
      setHistory(data);
    } catch (err) {
      if (err.message.toLowerCase().includes('session') || err.message.toLowerCase().includes('log in')) {
        handleLogout();
      } else {
        setPageError(err.message);
      }
    } finally {
      setLoadingHistory(false);
    }
  }

  function handleAuthSuccess(token, loggedInUser) {
    saveAuth(token, loggedInUser);
    setUser(loggedInUser);
    setPageError('');
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setHistory([]);
    setSelectedRecord(null);
    setPageError('');
  }

  async function handleCreateAdvice(formData) {
    setSubmitting(true);
    setPageError('');
    try {
      const saved = await submitAdvice(formData);
      setSelectedRecord(saved);
      setHistory((prev) => [saved, ...prev]);
      return true;
    } catch (err) {
      setPageError(err.message);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleViewRecord(id) {
    setPageError('');
    try {
      const record = await fetchAdviceById(id);
      setSelectedRecord(record);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPageError(err.message);
    }
  }

  async function handleDeleteRecord(id) {
    const confirmed = window.confirm('Delete this saved assessment?');
    if (!confirmed) return;

    setPageError('');
    try {
      await deleteAdvice(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (selectedRecord && selectedRecord.id === id) {
        setSelectedRecord(null);
      }
    } catch (err) {
      setPageError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="container main-content">
        {!user ? (
          <AuthForm onAuthSuccess={handleAuthSuccess} />
        ) : (
          <>
            {pageError && <div className="alert alert-error no-print">{pageError}</div>}

            {selectedRecord && <ResultCard record={selectedRecord} />}

            <AdviceForm onSubmit={handleCreateAdvice} loading={submitting} />

            <HistoryList
              items={history}
              activeId={selectedRecord?.id || null}
              onView={handleViewRecord}
              onDelete={handleDeleteRecord}
              loading={loadingHistory}
            />
          </>
        )}
      </main>

      <footer className="footer no-print">
        <div className="container">
          CloudWise &middot; Cloud Hackathon 2026 (25VA302) &middot; Cost values are illustrative estimates only.
          {IS_STANDALONE_MODE && ' (Standalone browser demo — data saved locally)'}
        </div>
      </footer>
    </div>
  );
}

export default App;
