'use client';
import { useApp } from '@/context/AppContext';
import { usePathname, useRouter } from 'next/navigation';

const NAV_ITEMS = {
  employee: [
    { section: 'Overview', items: [{ label: 'Dashboard', path: '/employee', icon: '📊' }] },
    { section: 'Goals', items: [
      { label: 'My Goals', path: '/employee/goals', icon: '🎯' },
      { label: 'Check-in', path: '/employee/checkin', icon: '📝' },
    ]},
  ],
  manager: [
    { section: 'Overview', items: [{ label: 'Dashboard', path: '/manager', icon: '📊' }] },
    { section: 'Team', items: [
      { label: 'Approvals', path: '/manager/approvals', icon: '✅' },
      { label: 'Team Check-ins', path: '/manager/checkins', icon: '👥' },
      { label: 'Shared Goals', path: '/manager/shared-goals', icon: '🔗' },
    ]},
  ],
  admin: [
    { section: 'Overview', items: [{ label: 'Dashboard', path: '/admin', icon: '📊' }] },
    { section: 'Management', items: [
      { label: 'Cycle Management', path: '/admin/cycles', icon: '🔄' },
      { label: 'Reports', path: '/admin/reports', icon: '📈' },
      { label: 'Audit Trail', path: '/admin/audit', icon: '📋' },
      { label: 'Analytics', path: '/admin/analytics', icon: '📉' },
      { label: 'Escalations', path: '/admin/escalations', icon: '⚡' },
    ]},
  ],
};

export default function Sidebar() {
  const { currentRole, currentUser } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const navGroups = NAV_ITEMS[currentRole] || [];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">A</div>
        <div>
          <div className="sidebar-logo-text">AtomQuest</div>
          <div className="sidebar-logo-sub">Goal Tracker</div>
        </div>
      </div>
      <nav className="sidebar-nav">
        {navGroups.map((group, gi) => (
          <div key={gi} className="sidebar-section">
            <div className="sidebar-section-title">{group.section}</div>
            {group.items.map((item, ii) => (
              <button
                key={ii}
                className={`sidebar-link ${pathname === item.path ? 'active' : ''}`}
                onClick={() => router.push(item.path)}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div style={{ padding: '16px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="avatar" style={{ background: currentUser.avatar_color }}>{currentUser.name.charAt(0)}</div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>{currentUser.name}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{currentRole}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
