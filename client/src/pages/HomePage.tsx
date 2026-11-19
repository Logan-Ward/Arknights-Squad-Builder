import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <header className="home-hero">
        <p className="eyebrow">OPERATOR SQUAD PLANNER // NO LOGIN REQUIRED</p>
        <h1>Arknights Squad Builder</h1>
        <p className="home-subtitle">
          Filter operators, assemble a squad for any stage, and share it with a link.
          Log in only if you want your builds to follow you across devices.
        </p>
        <div className="home-actions">
          <Link to="/builder" className="btn btn-primary">Open Builder</Link>
          {!user && <Link to="/register" className="btn btn-secondary">Create Account</Link>}
        </div>
      </header>
    </div>
  );
}
