'use client';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'next/navigation';

export default function RoleSwitcher() {
  const { currentRole, switchRole } = useApp();
  const router = useRouter();
  const roles = ['employee', 'manager', 'admin'];

  const handleSwitch = (role) => {
    switchRole(role);
    router.push(`/${role === 'employee' ? 'employee' : role === 'manager' ? 'manager' : 'admin'}`);
  };

  return (
    <div className="role-switcher">
      {roles.map(role => (
        <button
          key={role}
          className={`role-btn ${currentRole === role ? 'active' : ''}`}
          onClick={() => handleSwitch(role)}
        >
          {role === 'employee' ? '👤 Employee' : role === 'manager' ? '👔 Manager' : '⚙️ Admin'}
        </button>
      ))}
    </div>
  );
}
