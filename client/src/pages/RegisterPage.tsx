import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import InfoTooltip from '../components/InfoTooltip';
import type { SessionDuration } from '../types';
import Icon from '../components/Icon';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sessionDuration, setSessionDuration] = useState<SessionDuration>('30d');
  const [error, setError] = useState('');
  const [errorFields, setErrorFields] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorFields([]);
    setSubmitting(true);
    try {
      await register(username, email, password, sessionDuration);
      navigate('/builder');
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string; fields?: string[] } } })
        ?.response?.data;
      setError(data?.error ?? 'Registration failed.');
      setErrorFields(data?.fields ?? []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Account</p>
        <h2>Create Account</h2>
        {error && (
          <p className="error-msg">
            <Icon name="warning" />
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrorFields((f) => f.filter((field) => field !== 'username'));
              }}
              required
              minLength={2}
              className={errorFields.includes('username') ? 'input-error' : undefined}
            />
          </label>
          <div className="auth-form-field">
            <label htmlFor="register-email" className="label-with-info">
              Email
              <InfoTooltip label="Only used for account recovery if you forget your username or password." />
            </label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrorFields((f) => f.filter((field) => field !== 'email'));
              }}
              required
              className={errorFields.includes('email') ? 'input-error' : undefined}
            />
          </div>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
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
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
