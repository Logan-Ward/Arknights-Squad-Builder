import { Link, useLocation } from 'react-router-dom';

/**
 * Catch-all for any path no route matches (a mistyped URL, or a link to a
 * route that no longer exists), so the user gets a way forward instead of an
 * empty page. Borrows the auth pages' centered plate since it's the same
 * single-message layout.
 */
export default function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Error 404</p>
        <h2>Page Not Found</h2>
        <p>Nothing exists at {pathname}. Check the link for typos.</p>
        <p>
          Start over from{' '}<Link to="/">Home</Link>{' '}or the{' '}<Link to="/builder">Squad Builder</Link>.
        </p>
      </div>
    </div>
  );
}
