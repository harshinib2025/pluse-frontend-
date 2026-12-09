import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, BriefcaseBusiness, CheckSquare, ChevronLeft, ChevronRight,
  LayoutDashboard, LogOut, MessageCircle, Settings, Users, X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/chat', label: 'Messages', icon: MessageCircle },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/users', label: 'People', icon: Users, admin: true },
  { to: '/profile', label: 'My profile', icon: Settings }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { unread } = useRealtime();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function signOut() {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error(error);
    }
  }

  const sidebar = (
    <>
      <div className="brand-lockup">
        <div className="brand-mark"><BriefcaseBusiness size={19} /></div>
        {!collapsed && <div><strong>pulseworks</strong><small>AI WORKSPACE</small></div>}
        {mobileOpen && <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button>}
      </div>
      <div className="workspace-label">{!collapsed && 'WORKSPACE'}</div>
      <nav className="side-nav">
        {links.filter((item) => !item.admin || user?.role === 'admin').map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon size={19} strokeWidth={1.8} />
            {!collapsed && <span>{label}</span>}
            {!collapsed && label === 'Activity' && unread > 0 && <span className="nav-count">{unread}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="upgrade-card">
          {!collapsed && <><div className="upgrade-icon">✦</div><strong>Make work flow</strong><p>Bring your team’s best work together.</p></>}
          {collapsed && <span className="upgrade-icon">✦</span>}
        </div>
        <button className="nav-link signout" onClick={signOut}>
          <LogOut size={18} />{!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}>
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>{sidebar}</aside>
      {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <div className="main-column">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><span className="menu-bars">☰</span></button>
          <button className="icon-btn collapse-btn" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>Team hub</strong></div>
          <div className="topbar-actions">
            <NavLink to="/activity" className="icon-btn notification-trigger" aria-label="Notifications">
              <Bell size={19} />
              {unread > 0 && <i />}
            </NavLink>
            <div className="top-divider" />
            <button className="profile-chip" onClick={() => navigate('/profile')}>
              <span className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</span>
              <span className="profile-chip-name">{user?.name}</span>
              <span className="role-pill">{user?.role}</span>
            </button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="footer-note">Made for teams that move work forward <span>✦</span></footer>
      </div>
    </div>
  );
}
