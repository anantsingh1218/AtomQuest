'use client';
import Sidebar from '@/components/Sidebar';
import RoleSwitcher from '@/components/RoleSwitcher';
import ToastContainer from '@/components/ToastContainer';

export default function DashboardLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        {children}
      </div>
      <RoleSwitcher />
      <ToastContainer />
    </div>
  );
}
