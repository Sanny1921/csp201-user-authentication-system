import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, getToken } from '../api';
import { useAuth } from '../context/AuthContext';

// Decode the JWT payload (no verification here, the server already did that)
function decodeToken(token) {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (error) {
    return null;
  }
}

function formatTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
}

function formatRemaining(ms) {
  if (ms <= 0) return 'expired';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

export default function Dashboard() {
  const { user, logout, expireSession, setNotice } = useAuth();
  const navigate = useNavigate();
  const [token, setToken] = useState(getToken());
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const payload = token ? decodeToken(token) : null;

  // Load the logged in user through the protected route
  const loadMe = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/me');
      setResult({ label: 'GET /api/auth/me', status: 200, body: data });
    } catch (error) {
      if (error.status === 401) {
        expireSession();
        navigate('/login', { replace: true });
        return;
      }
      setResult({ label: 'GET /api/auth/me', status: error.status || 0, body: { message: error.message } });
    }
  }, [expireSession, navigate]);

  useEffect(() => {
    setToken(getToken());
    loadMe();
  }, [loadMe]);

  // Token expiry countdown - when it reaches zero the session is over
  useEffect(() => {
    if (!payload || !payload.exp) return;
    const tick = () => {
      const left = payload.exp * 1000 - Date.now();
      setRemaining(left);
      if (left <= 0) {
        expireSession();
        navigate('/login', { replace: true });
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [payload, expireSession, navigate]);

  const callProfile = async () => {
    setBusy(true);
    try {
      const data = await apiRequest('/api/users/profile');
      setResult({ label: 'GET /api/users/profile (with token)', status: 200, body: data });
    } catch (error) {
      setResult({ label: 'GET /api/users/profile (with token)', status: error.status || 0, body: { message: error.message, code: error.code } });
    } finally {
      setBusy(false);
    }
  };

  const callAdmin = async () => {
    setBusy(true);
    try {
      const data = await apiRequest('/api/users');
      setResult({ label: 'GET /api/users (admin only)', status: 200, body: data });
    } catch (error) {
      setResult({ label: 'GET /api/users (admin only)', status: error.status || 0, body: { message: error.message, code: error.code } });
    } finally {
      setBusy(false);
    }
  };

  // Same request with no Authorization header - the JWT middleware must reject it
  const callWithoutToken = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/users/profile');
      const data = await response.json();
      setResult({ label: 'GET /api/users/profile (no token)', status: response.status, body: data });
    } catch (error) {
      setResult({ label: 'GET /api/users/profile (no token)', status: 0, body: { message: error.message } });
    } finally {
      setBusy(false);
    }
  };

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="dashboard">
      <div className="dashboard-head">
        <div>
          <h1>Dashboard</h1>
          <p className="subtitle">This page only loads with a valid JWT. The user info comes from the protected API route.</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onLogout}>
          Log out
        </button>
      </div>

      <div className="grid">
        <section className="panel">
          <h2>Logged in user</h2>
          <dl className="details">
            <dt>Name</dt>
            <dd data-testid="user-name">{user ? user.name : '-'}</dd>
            <dt>Email</dt>
            <dd data-testid="user-email">{user ? user.email : '-'}</dd>
            <dt>Role</dt>
            <dd>
              <span className="badge">{user ? user.role : '-'}</span>
            </dd>
            <dt>Member since</dt>
            <dd>{user ? formatTime(user.createdAt) : '-'}</dd>
          </dl>
        </section>

        <section className="panel">
          <h2>JWT session</h2>
          <dl className="details">
            <dt>Issued at</dt>
            <dd>{payload ? formatTime(payload.iat * 1000) : '-'}</dd>
            <dt>Expires at</dt>
            <dd>{payload ? formatTime(payload.exp * 1000) : '-'}</dd>
            <dt>Time left</dt>
            <dd className={remaining < 60000 ? 'warn' : ''} data-testid="time-left">
              {formatRemaining(remaining)}
            </dd>
            <dt>Token</dt>
            <dd className="token">{token ? `${token.slice(0, 22)}...${token.slice(-8)}` : '-'}</dd>
          </dl>
        </section>
      </div>

      <section className="panel">
        <h2>Protected routes</h2>
        <p className="hint">Run the same requests the assignment asks for and see the status codes.</p>
        <div className="actions">
          <button type="button" className="btn btn-small" onClick={callProfile} disabled={busy}>
            GET /api/users/profile
          </button>
          <button type="button" className="btn btn-small" onClick={callAdmin} disabled={busy}>
            GET /api/users (admin only)
          </button>
          <button type="button" className="btn btn-small btn-ghost" onClick={callWithoutToken} disabled={busy}>
            Same route without token
          </button>
        </div>

        {result && (
          <div className="result">
            <div className="result-head">
              <span className="result-label">{result.label}</span>
              <span className={result.status === 200 ? 'status ok' : 'status bad'}>
                {result.status === 200 ? '200 OK' : `${result.status} ${result.status === 401 ? 'Unauthorized' : result.status === 403 ? 'Forbidden' : 'Error'}`}
              </span>
            </div>
            <pre>{JSON.stringify(result.body, null, 2)}</pre>
          </div>
        )}
      </section>
    </div>
  );
}
