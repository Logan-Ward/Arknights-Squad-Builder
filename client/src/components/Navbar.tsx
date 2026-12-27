import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

// Shown two ways: under the "Challenge" dropdown on wide screens (short
// labels, since the trigger already says "Challenge"), and as plain rows in
// the narrow-screen menu panel, where there's no trigger to give that context.
const CHALLENGE_LINKS = [
  { to: '/challenge/create', label: 'Create', flatLabel: 'Create Challenge' },
  { to: '/challenges/my', label: 'My Challenges', flatLabel: 'My Challenges' },
  { to: '/challenges/solutions', label: 'My Solutions', flatLabel: 'My Solutions' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [challengeOpen, setChallengeOpen] = useState(false);
  // Narrow screens only (≤768px): the links collapse into a panel behind a
  // menu button. On wide screens the toggle is hidden and this stays unused.
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setChallengeOpen(false);
      }
      if (navRef.current && !navRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Any navigation — a nav link, or a link elsewhere on the page — closes both
  // menus, so an open panel never lingers over the page it just led to.
  useEffect(() => {
    setMenuOpen(false);
    setChallengeOpen(false);
  }, [location.pathname, location.search]);

  // Escape closes the panel and returns focus to its toggle, so keyboard
  // users aren't left focused inside a panel that just disappeared.
  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar" ref={navRef}>
      {/* Full title on wide screens, home icon on narrow ones (toggled in CSS).
          The aria-label matches the visible title so both widths share one name. */}
      <Link to="/" className="navbar-brand" aria-label="Arknights Squad Builder">
        <span className="navbar-brand-title" aria-hidden="true">
          Arknights Squad Builder
        </span>
        <Icon name="home" className="navbar-brand-icon" />
      </Link>
      <button
        ref={menuToggleRef}
        type="button"
        className="navbar-menu-toggle"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
        aria-controls="navbar-links"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
      >
        <Icon name={menuOpen ? 'close' : 'menu'} />
      </button>
      <div id="navbar-links" className={`navbar-links${menuOpen ? ' is-open' : ''}`}>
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
              {CHALLENGE_LINKS.map(({ to, label }) => (
                <Link key={to} to={to} onClick={() => setChallengeOpen(false)}>
                  {label}
                </Link>
              ))}
            </div>
          )}
        </div>
        {CHALLENGE_LINKS.map(({ to, flatLabel }) => (
          <Link key={to} to={to} className="navbar-panel-only">
            {flatLabel}
          </Link>
        ))}

        {user ? (
          <>
            <span className="navbar-user">{user.username}</span>
            <button onClick={handleLogout}>Log Out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log In</Link>
            <Link to="/register">Create Account</Link>
          </>
        )}
      </div>
    </nav>
  );
}
