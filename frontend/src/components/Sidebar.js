import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const navMap = {
  student: [
    { to: '/student', label: '🏠 Dashboard' },
    { to: '/book',    label: '📅 Book Meal' },
    { to: '/my-qr',  label: '📲 My QR Code' },
    { to: '/wallet',  label: '💰 Wallet' },
  ],
  manager: [
    { to: '/manager', label: '📊 Dashboard' },
    { to: '/scanner', label: '📷 QR Scanner' },
    { to: '/wallet',  label: '💰 Financials' },
  ],
  admin: [
    { to: '/admin',   label: '⚙️ Admin Panel' },
    { to: '/scanner', label: '📷 QR Scanner' },
  ],
};

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const links = navMap[user?.role] || [];

  return (
    <aside className="sidebar">
      <h2>🍽️ OmniMess</h2>
      <div style={{ padding: '0 24px 16px', fontSize: '.85rem', color: 'var(--muted)', borderBottom: '1px solid var(--border)', marginBottom: '16px' }}>
        <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '.95rem', marginBottom: '2px' }}>{user?.name}</div>
        <div style={{ textTransform: 'uppercase', fontSize: '.75rem', letterSpacing: '0.05em' }}>{user?.role}</div>
      </div>
      <nav>
        {links.map(l => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => isActive ? 'active' : ''}>{l.label}</NavLink>
        ))}
      </nav>
      <div style={{ padding: '24px 16px' }}>
        <button className="btn btn-outline w-full" onClick={handleLogout}>
          🚪 Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;