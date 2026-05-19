'use client';
import { useApp } from '@/context/AppContext';
import { useState } from 'react';

export default function Header({ title, subtitle }) {
  const { currentUser, notifications } = useApp();
  const [showNotifs, setShowNotifs] = useState(false);
  const unread = notifications.filter(n => !n.is_read).length;

  return (
    <header className="header">
      <div className="header-left">
        <div>
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="header-right">
        <div className="notif-bell" onClick={() => setShowNotifs(!showNotifs)}>
          <span style={{ fontSize: '20px', cursor: 'pointer' }}>🔔</span>
          {unread > 0 && <span className="notif-badge">{unread}</span>}
          {showNotifs && (
            <div className="notif-dropdown">
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '14px' }}>
                Notifications
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>No notifications</div>
              ) : notifications.slice(0, 5).map(n => (
                <div key={n.id} className={`notif-item ${!n.is_read ? 'unread' : ''}`}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{n.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{n.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="avatar" style={{ background: currentUser.avatar_color }}>
          {currentUser.name.charAt(0)}
        </div>
      </div>
    </header>
  );
}
