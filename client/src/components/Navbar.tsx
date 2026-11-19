import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [challengeOpen, setChallengeOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setChallengeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand" aria-label="Home" title="Home">
        <span className="material-symbols-sharp" aria-hidden="true">home</span>
      </Link>
      <div className="navbar-links">
        <Link to="/builder">Builder</Link>
        <Link to="/my-squads">My Squads</Link>

        <div className="nav-dropdown" ref={dropdownRef}>
          <button
            className="nav-dropdown-trigger"
            onClick={() => setChallengeOpen((o) => !o)}
            aria-expanded={challengeOpen}
          >
            Challenge ▾
          </button>
          {challengeOpen && (
            <div className="nav-dropdown-menu">
              <Link to="/challenge/create" onClick={() => setChallengeOpen(false)}>Create</Link>
              <Link to="/challenges/my" onClick={() => setChallengeOpen(false)}>My Challenges</Link>
              <Link to="/challenges/solutions" onClick={() => setChallengeOpen(false)}>My Solutions</Link>
            </div>
          )}
        </div>

        {user ? (
          <>
            <span className="navbar-user">{user.username}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
