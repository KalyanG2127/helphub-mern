import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('helphub_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem('helphub_token')).finally(() => setLoading(false));
  }, []);
  const authenticate = async (path, payload) => {
    const { data } = await api.post(`/auth/${path}`, payload);
    localStorage.setItem('helphub_token', data.token); setUser(data.user); return data.user;
  };
  const updateProfile = async payload => {
    const { data } = await api.patch('/auth/me', payload);
    setUser(data.user);
    return data.user;
  };
  const logout = () => { localStorage.removeItem('helphub_token'); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login: p => authenticate('login', p), register: p => authenticate('register', p), updateProfile, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
