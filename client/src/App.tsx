import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RecoverPage from './pages/RecoverPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SquadBuilderPage from './pages/SquadBuilderPage';
import MySquadsPage from './pages/MySquadsPage';
import ChallengeBuilderPage from './pages/ChallengeBuilderPage';
import ChallengeReceivedPage from './pages/ChallengeReceivedPage';
import MyChallengesPage from './pages/MyChallengesPage';
import MySolutionsPage from './pages/MySolutionsPage';
import NotFoundPage from './pages/NotFoundPage';
import { usePageViews } from './lib/analytics';
import { usePageMeta } from './lib/pageMeta';
import './styles.css';

// Dev-only test-data tool. Lazy so production builds, where the route below
// isn't registered, drop the page from the bundle entirely.
const DevSeedPage = import.meta.env.DEV ? lazy(() => import('./pages/DevSeedPage')) : null;

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

/** The whole app minus its router, which differs for the build-time render (prerender.tsx). */
export function AppShell() {
  return (
    <AuthProvider>
      <RouteEffects />
      <Navbar />
      {/* tabIndex=-1: without it, Chromium/Firefox add this to the Tab
          order on their own because it's a scroll container (overflow-y:
          auto below) — a real, empty tab stop with no visible content of
          its own, which reads as a stray focus ring spanning the page. -1
          keeps it out of Tab while leaving it focusable programmatically
          if that's ever needed (e.g. focus-on-route-change). */}
      <div className="main-content" tabIndex={-1}>
        <main className="main-content-inner">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/recover" element={<RecoverPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/builder" element={<SquadBuilderPage />} />
            <Route path="/my-squads" element={<MySquadsPage />} />
            <Route path="/challenge/create" element={<ChallengeBuilderPage />} />
            <Route path="/challenge/view" element={<ChallengeReceivedPage />} />
            <Route path="/challenge/:id" element={<ChallengeReceivedPage />} />
            <Route path="/challenges/my" element={<MyChallengesPage />} />
            <Route path="/challenges/solutions" element={<MySolutionsPage />} />
            {DevSeedPage && (
              <Route
                path="/dev/seed"
                element={
                  <Suspense fallback={null}>
                    <DevSeedPage />
                  </Suspense>
                }
              />
            )}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}

/** Renders nothing; exists so the page-view and page-meta hooks run inside the router. */
function RouteEffects() {
  usePageViews();
  usePageMeta();
  return null;
}
