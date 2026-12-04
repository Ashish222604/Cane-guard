import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('cg-token');
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setUser(null);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    api
      .me()
      .then((data) => {
        if (!cancelled) setUser(data?.user || data);
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setToken(null);
          try {
            localStorage.removeItem('cg-token');
          } catch {
            // Ignore storage failures.
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const persistToken = useCallback((value) => {
    setToken(value);
    try {
      if (value) localStorage.setItem('cg-token', value);
      else localStorage.removeItem('cg-token');
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await api.login(email, password);
      persistToken(data.access_token);
      setUser(data.user || null);
      return data;
    },
    [persistToken],
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.register(payload);
      if (data.access_token) {
        persistToken(data.access_token);
        setUser(data.user || null);
      }
      return data;
    },
    [persistToken],
  );

  const logout = useCallback(() => {
    persistToken(null);
    setUser(null);
  }, [persistToken]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user?.is_admin),
      login,
      register,
      logout,
      setUser,
    }),
    [user, token, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
