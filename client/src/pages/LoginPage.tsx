import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { SessionDuration } from '../types';
import { errorStatus, rateLimitMessage } from '../lib/apiError';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [sessionDuration, setSessionDuration] = useState<SessionDuration>('30d');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password, sessionDuration);
      navigate('/builder');
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Account</p>
        <h2>Log In</h2>
        {error && <p className="error-msg">{error}</p>}
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <label>
            Stay logged in
            <select
              value={sessionDuration}
              onChange={(e) => setSessionDuration(e.target.value as SessionDuration)}
            >
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
              <option value="forever">Indefinitely</option>
            </select>
          </label>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log In'}
          </button>
        </form>
        <p>
          Forgot username/password? <Link to="/recover">Recover</Link>
        </p>
      </div>
    </div>
  );
}

// Only a 401 means the credentials were wrong; a rate limit or an outage needs
// waiting, not retyping.
function loginErrorMessage(err: unknown): string {
  if (errorStatus(err) === 401) return 'Invalid username or password.';
  return rateLimitMessage(err) ?? 'Could not log in. Try again in a few minutes.';
}
