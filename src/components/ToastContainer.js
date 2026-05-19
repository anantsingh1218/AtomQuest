'use client';
import { useApp } from '@/context/AppContext';

export default function ToastContainer() {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
          <span style={{ fontSize: '14px', fontWeight: 500 }}>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
