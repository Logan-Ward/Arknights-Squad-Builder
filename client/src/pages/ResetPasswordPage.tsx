import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { auth } from '../api';

const MIN_PASSWORD_LENGTH = 8;

/**
 * Landing page for the link in a recovery email (`/reset-password?token=...`).
 * Sets a new password; the token is single-use and expires server-side.
 */
export default function ResetPasswordPage() {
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
          <p>This reset link is missing its token. Open the link from your recovery email again, or request a new one.</p>
        ) : done ? (
          <p>Password changed. Log in with your new password.</p>
        ) : (
          <>
            {error && (
              <p className="error-msg">
                <span className="material-symbols-sharp" aria-hidden="true">warning</span>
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
