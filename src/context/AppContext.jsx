import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getAuth, setAuth, clearAuth, initStorage, getUsers, getSettings, onCacheChange,
} from '../utils/storage';
import { supabase } from '../lib/supabase';
import { initTime } from '../utils/time';
import { onAppResume } from '../utils/native';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [settings, setSettingsState] = useState({});
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setUsers(getUsers().filter(u => u.role !== 'admin' && u.role !== 'helper'));
    setSettingsState(getSettings());
  }, []);

  useEffect(() => {
    onCacheChange(refresh);

    (async () => {
      try {
        await Promise.all([initStorage(), initTime()]);
      } catch (e) {
        console.error('[AppContext init]', e);
      } finally {
        const auth = getAuth();
        if (auth) setCurrentUser(auth);
        refresh();
        setLoading(false);
      }
    })();

    // Realtime: tinglashga oson bo'lsin uchun barcha jadvallar
    const channel = supabase
      .channel('public-db')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' },      () => initStorage())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' },   () => initStorage())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'extra_fees' }, () => initStorage())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => initStorage())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' },   () => initStorage())
      .subscribe();

    // Zaxira yangilash mexanizmlari (APK'da realtime ishlamasligi mumkin):
    const reload = () => { initStorage().catch(() => {}); };

    // 1) Ekran ko'rinadigan/fokusga qaytganda
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', reload);

    // 2) Mobil ilova fondan qaytganda (Capacitor)
    const removeResume = onAppResume(reload);

    // 3) Davriy so'rov (har 30 soniya) — eng ishonchli zaxira
    const poll = setInterval(reload, 30000);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', reload);
      removeResume();
      clearInterval(poll);
    };
  }, [refresh]);

  const login = useCallback((user) => {
    setAuth(user);
    setCurrentUser(user);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setCurrentUser(null);
  }, []);

  // Sessiya muddati (1 soat) tugaganda avtomatik chiqarish — ilova ochiq
  // turganda ham. getAuth() muddati tugagan bo'lsa null qaytaradi.
  useEffect(() => {
    if (!currentUser) return;
    const check = () => { if (!getAuth()) { setCurrentUser(null); } };
    const id = setInterval(check, 60 * 1000);
    return () => clearInterval(id);
  }, [currentUser]);

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  return (
    <AppContext.Provider value={{ currentUser, users, settings, toasts, loading, login, logout, refresh, toast }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
