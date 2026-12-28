import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth } from '../api';
import { mergeSquadsFromAccount } from '../lib/squadSync';
import { mergeChallengesFromAccount } from '../lib/challengeSync';
import { mergeSolutionsFromAccount } from '../lib/solutionSync';
import type { SessionDuration, User } from '../types';

// Best-effort — a failed background merge shouldn't block sign-in, so every
// caller of this just fires it and moves on rather than awaiting/handling it.
function mergeAllFromAccount(): void {
  mergeSquadsFromAccount().catch(() => {});
  mergeChallengesFromAccount().catch(() => {});
  mergeSolutionsFromAccount().catch(() => {});
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (username: string, password: string, sessionDuration: SessionDuration) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
    sessionDuration: SessionDuration,
  ) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // No window when the homepage is rendered at build time (prerender.tsx).
  const [token, setToken] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : localStorage.getItem('token'),
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    auth
      .me()
      .then((u) => {
        setUser(u);
        mergeAllFromAccount();
      })
      .catch(() => {
        localStorage.removeItem('token');
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = async (username: string, password: string, sessionDuration: SessionDuration) => {
    const data = await auth.login(username, password, sessionDuration);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    mergeAllFromAccount();
  };

  const register = async (
    username: string,
    email: string,
    password: string,
    sessionDuration: SessionDuration,
  ) => {
    const data = await auth.register(username, email, password, sessionDuration);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    mergeAllFromAccount();
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
