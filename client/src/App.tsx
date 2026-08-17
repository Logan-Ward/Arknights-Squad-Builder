import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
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
        <main className="main-content">
          <div className="main-content-inner">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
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
