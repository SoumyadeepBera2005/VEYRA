import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    notification_enabled: true,
    theme: 'light',
    time_format: '12h',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  });
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('meditrack_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const [meRes, settingsRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/settings'),
      ]);
      setUser(meRes.data.user);
      setSettings(settingsRes.data.settings);
    } catch {
      localStorage.removeItem('meditrack_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('meditrack_token', res.data.token);
    setUser(res.data.user);
    try {
      const settingsRes = await api.get('/settings');
      setSettings(settingsRes.data.settings);
    } catch {
      // ignore
    }
    return res.data.user;
  };

  const register = async (name, email, password) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    const res = await api.post('/auth/register', { name, email, password, timezone });
    localStorage.setItem('meditrack_token', res.data.token);
    setUser(res.data.user);
    try {
      const settingsRes = await api.get('/settings');
      setSettings(settingsRes.data.settings);
    } catch {
      // ignore
    }
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('meditrack_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        settings,
        setSettings,
        loading,
        login,
        register,
        logout,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
