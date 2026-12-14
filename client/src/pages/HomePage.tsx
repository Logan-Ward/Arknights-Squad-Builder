import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <header className="home-hero">
        <p className="eyebrow">STAGE PLANNER // CHALLENGE SQUAD CREATOR</p>
        <h1>Arknights Squad Builder</h1>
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
