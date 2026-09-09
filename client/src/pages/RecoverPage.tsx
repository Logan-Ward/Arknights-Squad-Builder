import { Link } from 'react-router-dom';

export default function RecoverPage() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Account</p>
        <h2>Recover Account</h2>
        <p>
          Account recovery isn't available yet. In the meantime, contact whoever
          runs this instance for help regaining access.
        </p>
        <p>Remember your username and password? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
