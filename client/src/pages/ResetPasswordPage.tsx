import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { auth } from '../api';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';

const MIN_PASSWORD_LENGTH = 8;

/**
 * Landing page for the link in a recovery email (`/reset-password?token=...`).
 * Sets a new password, which signs the account out everywhere; the token is
 * single-use and expires server-side.
 */
export default function ResetPasswordPage() {
  const { logout } = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await auth.resetPassword(token, password);
      // The reset revoked every session, including any in this browser.
      logout();
      setDone(true);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string } } })?.response?.data;
      setError(data?.error ?? 'Could not reset the password. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Account</p>
        <h2>Set New Password</h2>
        {!token ? (
          <p>
            This reset link is missing its token. Open the link from your recovery email again, or
            request a new one.
          </p>
        ) : done ? (
          <p>Password changed, and all devices signed out. Log in with your new password.</p>
        ) : (
          <>
            {error && (
              <p className="error-msg">
                <Icon name="warning" />
                {error}
              </p>
            )}
            <form onSubmit={handleSubmit} className="auth-form">
              <label>
                New password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Password'}
              </button>
            </form>
          </>
        )}
        <p>
          {done ? 'Ready?' : 'Link expired?'}{' '}
          {done ? <Link to="/login">Log in</Link> : <Link to="/recover">Request a new one</Link>}
        </p>
      </div>
    </div>
  );
}
