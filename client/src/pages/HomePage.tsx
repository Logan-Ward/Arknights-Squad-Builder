import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: 'filter_alt',
    title: 'Filter Operators',
    body: 'Browse by class, subclass, rarity, tags, faction, or artist — or narrow the list to operators you actually own.',
  },
  {
    icon: 'map',
    title: 'Build for Any Stage',
    body: 'Assign a squad to any of 1,900+ main and event stages and see each operator’s Sanity cost as you build.',
  },
  {
    icon: 'bookmark',
    title: 'Save Your Builds',
    body: 'Squads save to this browser automatically. Log in and they sync across every device you use.',
  },
  {
    icon: 'share',
    title: 'Share With a Link',
    body: 'Every squad gets a self-contained link. Anyone can open it and see the build — no account required.',
  },
  {
    icon: 'rule',
    title: 'Set Challenge Constraints',
    body: 'Cap rarity, restrict classes, ban specific operators, or limit the Sanity budget, then send the challenge to another Doctor.',
  },
  {
    icon: 'history',
    title: 'Track Challenges & Solutions',
    body: 'Review every challenge you’ve created and every solution you’ve submitted from My Challenges and My Solutions.',
  },
];

const USE_CASES = [
  {
    title: 'Plan before you commit',
    body: 'Test a squad against a stage’s Sanity cost and enemy composition before spending resources to recruit or promote anyone.',
  },
  {
    title: 'Prove a clear is possible',
    body: 'Build a squad under tight constraints — low rarity, a single class, no meta picks — and share the link as proof.',
  },
  {
    title: 'Challenge another Doctor',
    body: 'Set the rules — banned operators, rarity caps, a Sanity budget — and send a challenge link for someone else to solve.',
  },
  {
    title: 'Come back to it later',
    body: 'Squads and challenges you save stick around in this browser with no login. Create an account only when you want them on another device.',
  },
];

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

      <section className="home-section">
        <p className="eyebrow"><span className="data-value">{FEATURES.length}</span> Capabilities</p>
        <h2>What you can do</h2>
        <div className="home-features">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <span className="material-symbols-sharp feature-icon" aria-hidden="true">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section">
        <p className="eyebrow"><span className="data-value">{USE_CASES.length}</span> Use Cases</p>
        <h2>Ways Doctors use it</h2>
        <div className="home-usecases">
          {USE_CASES.map((u) => (
            <div className="usecase-row" key={u.title}>
              <h3>{u.title}</h3>
              <p>{u.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
