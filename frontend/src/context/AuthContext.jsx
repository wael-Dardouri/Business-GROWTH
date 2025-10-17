import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { jwtDecode } from 'jwt-decode';
import { fetchMe } from '../services/auth';

const STORAGE_TOKEN_KEY = 'bg_token';
const STORAGE_USER_KEY = 'bg_user';

const AuthCtx = createContext({
  token: '',
  user: null,
  isAuthenticated: false,
  initializing: false,
  login: () => {},
  logout: () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN_KEY) || '');
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [initializing, setInitializing] = useState(Boolean(token));
  const skipNextSync = useRef(false);

  const clearSession = useCallback(() => {
    setToken('');
    setUser(null);
    setInitializing(false);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
  }, []);

  const persistSession = useCallback((nextToken, nextUser = null) => {
    setToken(nextToken);
    localStorage.setItem(STORAGE_TOKEN_KEY, nextToken);
    if (nextUser) {
      setUser(nextUser);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) {
      clearSession();
      return null;
    }
    setInitializing(true);
    try {
      const me = await fetchMe();
      setUser(me);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(me));
      setInitializing(false);
      return me;
    } catch (err) {
      clearSession();
      throw err;
    }
  }, [token, clearSession]);

  const login = useCallback(
    (nextToken, nextUser) => {
      if (!nextToken) throw new Error('Token manquant');
      persistSession(nextToken, nextUser || null);
      setInitializing(false);
      if (nextUser) skipNextSync.current = true;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      clearSession();
      return;
    }

    try {
      const { exp } = jwtDecode(token);
      if (exp && exp * 1000 < Date.now()) {
        clearSession();
        return;
      }
    } catch {
      clearSession();
      return;
    }

    if (skipNextSync.current) {
      skipNextSync.current = false;
      return;
    }

    refreshUser().catch(() => {});
  }, [token, clearSession, refreshUser]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      initializing,
      login,
      logout,
      refreshUser,
    }),
    [token, user, initializing, login, logout, refreshUser]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
