import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'handyworx_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (data.token && data.user) {
          setToken(data.token);
          setUser(data.user);
        }
      } catch (_) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = (data) => {
    const { token: t, user: u } = data;
    setToken(t);
    setUser(u);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: t, user: u }));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const updateUser = (partial) => {
    if (!user) return;
    const next = { ...user, ...partial };
    setUser(next);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (data.token) localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, user: next }));
      } catch (_) {}
    }
  };

  const value = { user, token, login, logout, updateUser, loading, isAdmin: user?.role === 'Admin', isProvider: user?.role === 'ServiceProvider', isClient: user?.role === 'Client' };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
