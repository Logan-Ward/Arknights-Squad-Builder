import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../api';
import { rateLimitMessage } from '../lib/apiError';
import Icon from '../components/Icon';

/**
 * Requests a recovery email containing the account's username and a
 * password reset link. The server answers the same way whether or not the
 * email is registered, so the confirmation can't confirm that either.
 */
export default function RecoverPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await auth.recover(email);
      setSentTo(email);
    } catch (err) {
      setError(
        rateLimitMessage(err) ?? 'Could not send the recovery email. Try again in a few minutes.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Account</p>
        <h2>Recover Account</h2>
        {sentTo ? (
          <p>
            If an account is registered to {sentTo}, an email with its username and a password reset
            link is on its way. The link expires in 60 minutes.
          </p>
        ) : (
          <>
            <p>
              Enter the email you registered with. We'll send your username and a link to set a new
              password.
            </p>
            {error && (
              <p className="error-msg">
                <Icon name="warning" />
                {error}
              </p>
            )}
            <form onSubmit={handleSubmit} className="auth-form">
              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Recovery Email'}
              </button>
            </form>
          </>
        )}
        <p>
          Remember your username and password? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
