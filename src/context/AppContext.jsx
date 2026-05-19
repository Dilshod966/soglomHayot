import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAuth, setAuth, clearAuth, initStorage, getUsers, getSettings } from '../utils/storage';
import { initTime } from '../utils/time';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [settings, setSettingsState] = useState({});
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initStorage();
    const auth = getAuth();
    if (auth) setCurrentUser(auth);
    refresh();
    initTime().finally(() => setLoading(false));
  }, []);

  const refresh = useCallback(() => {
    setUsers(getUsers().filter(u => u.role !== 'admin'));
    setSettingsState(getSettings());
  }, []);

  const login = useCallback((user) => {
    setAuth(user);
    setCurrentUser(user);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setCurrentUser(null);
  }, []);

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
