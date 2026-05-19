'use client';
import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AppContext = createContext(null);

const ROLE_USER_MAP = {
  admin: { id: 1, name: 'Vikram Desai', email: 'vikram.desai@atomquest.com', role: 'admin', department: 'Human Resources', avatar_color: '#8B5CF6' },
  manager: { id: 2, name: 'Meera Patel', email: 'meera.patel@atomquest.com', role: 'manager', department: 'Engineering', avatar_color: '#EC4899' },
  employee: { id: 3, name: 'Anant Singh', email: 'anant.singh@atomquest.com', role: 'employee', department: 'Engineering', avatar_color: '#6366F1' },
};

export function AppProvider({ children }) {
  const [currentRole, setCurrentRole] = useState('employee');
  const [currentUser, setCurrentUser] = useState(ROLE_USER_MAP.employee);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const switchRole = useCallback((role) => {
    setCurrentRole(role);
    setCurrentUser(ROLE_USER_MAP[role]);
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/notifications?userId=${currentUser.id}`);
      const data = await res.json();
      if (data.notifications) setNotifications(data.notifications);
    } catch (e) { console.error(e); }
  }, [currentUser.id]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  return (
    <AppContext.Provider value={{ currentRole, currentUser, switchRole, notifications, fetchNotifications, toasts, addToast }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
