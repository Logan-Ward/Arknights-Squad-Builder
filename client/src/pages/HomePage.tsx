import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <header className="home-hero">
        <p className="eyebrow">STAGE PLANNER // CHALLENGE SQUAD CREATOR</p>
        <h1>Arknights Squad Builder</h1>
        <p className="home-intro">
          Plan a squad for any Arknights stage and share it as a link. Or build a challenge: limit
          each slot by class, rarity or operator, then send it to friends to solve. Everything works
          without an account; sign in only to sync your work across devices.
        </p>
        <div className="home-actions">
          <Link to="/builder" className="btn btn-primary">
            Open Builder
          </Link>
          {!user && (
            <Link to="/register" className="btn btn-secondary">
              Create Account
            </Link>
          )}
        </div>
      </header>
    </div>
  );
}
