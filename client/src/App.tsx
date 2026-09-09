import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RecoverPage from './pages/RecoverPage';
import SquadBuilderPage from './pages/SquadBuilderPage';
import MySquadsPage from './pages/MySquadsPage';
import LocalSquadViewPage from './pages/LocalSquadViewPage';
import SharedSquadPage from './pages/SharedSquadPage';
import ChallengeBuilderPage from './pages/ChallengeBuilderPage';
import ChallengeReceivedPage from './pages/ChallengeReceivedPage';
import MyChallengesPage from './pages/MyChallengesPage';
import MySolutionsPage from './pages/MySolutionsPage';
import DevSeedPage from './pages/DevSeedPage';
import './styles.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        {/* tabIndex=-1: without it, Chromium/Firefox add this to the Tab
            order on their own because it's a scroll container (overflow-y:
            auto below) — a real, empty tab stop with no visible content of
            its own, which reads as a stray focus ring spanning the page. -1
            keeps it out of Tab while leaving it focusable programmatically
            if that's ever needed (e.g. focus-on-route-change). */}
        <main className="main-content" tabIndex={-1}>
          <div className="main-content-inner">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/recover" element={<RecoverPage />} />
              <Route path="/builder" element={<SquadBuilderPage />} />
              <Route path="/my-squads" element={<MySquadsPage />} />
              <Route path="/my-squads/:id" element={<LocalSquadViewPage />} />
              <Route path="/share" element={<SharedSquadPage />} />
              <Route path="/challenge/create" element={<ChallengeBuilderPage />} />
              <Route path="/challenge/view" element={<ChallengeReceivedPage />} />
              <Route path="/challenge/:shareId" element={<ChallengeReceivedPage />} />
              <Route path="/challenges/my" element={<MyChallengesPage />} />
              <Route path="/challenges/solutions" element={<MySolutionsPage />} />
              <Route path="/dev/seed" element={<DevSeedPage />} />
            </Routes>
          </div>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
