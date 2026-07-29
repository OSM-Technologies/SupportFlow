import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { User, LoginCredentials, AuthTokens } from '@/features/auth/types/auth.types';
import authApi from '@/lib/auth-api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isInitialized: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    if (!stored) return null;
    try {
      const parsed = JSON.parse(stored);
      if (parsed && typeof parsed === 'object' && parsed.email) return parsed;
      return null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const initAttempted = useRef(false);

  const isAuthenticated = !!user && !!localStorage.getItem('accessToken');

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    if (u) {
      localStorage.setItem('user', JSON.stringify(u));
    } else {
      localStorage.removeItem('user');
    }
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      const { data } = await authApi.post<AuthTokens>('/auth/login', credentials);

      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);

      const tokenPayload = JSON.parse(atob(data.accessToken.split('.')[1]));
      const permissions = tokenPayload.permissions || [];

      const { data: userData } = await authApi.get<User>('/auth/me', {
        headers: { Authorization: `Bearer ${data.accessToken}` },
      });

      setUser({ ...userData, permissions });
    } finally {
      setIsLoading(false);
    }
  }, [setUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  }, [setUser]);

  useEffect(() => {
    if (initAttempted.current) return;
    initAttempted.current = true;

    const token = localStorage.getItem('accessToken');
    if (!token) {
      setUser(null);
      setIsInitialized(true);
      return;
    }

    let cancelled = false;

    authApi.get<User>('/auth/me')
      .then(({ data }) => {
        if (!cancelled) setUser(data);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error?.response?.status === 401) {
          localStorage.removeItem('user');
          setUserState(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsInitialized(true);
      });

    return () => { cancelled = true; };
  }, [setUser]);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated, isInitialized, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
