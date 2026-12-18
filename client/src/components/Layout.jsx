import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, BookOpen, Bot, Building2, LayoutDashboard, LifeBuoy, LogOut, Plus, Ticket, Users, UsersRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [workspaceName, setWorkspaceName] = useState('Customer Support');
  const [workspaceError, setWorkspaceError] = useState('');
  const isStaff = ['agent', 'admin'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnread(data.unread);
      setNotificationError('');
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not load notifications.');
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/workspace/settings')
      .then(({ data }) => { if (active) setWorkspaceName(data.settings.workspaceName); })
      .catch(error => { if (active) setWorkspaceError(error.response?.data?.message || 'Could not load workspace settings.'); });
    return () => { active = false; };
  }, []);

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const openNotification = async notification => {
    try {
      if (!notification.readAt) {
        await api.patch(`/notifications/${notification._id}/read`);
        setNotifications(current => current.map(item => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item));
        setUnread(current => Math.max(0, current - 1));
      }
      setShowNotifications(false);
      navigate(`/tickets/${notification.ticket?._id}`);
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not open this notification.');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(current => current.map(item => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnread(0);
      setNotificationError('');
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not update notifications.');
    }
  };

  return <div className="app-shell helphub-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand">
        <span className="brand-mark"><LifeBuoy size={22} /></span>
        <span>HelpHub</span>
      </NavLink>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        <div className="nav-section-label">{workspaceName}</div>
        <NavLink to="/" end><LayoutDashboard size={18} /><span>Overview</span></NavLink>
        <NavLink to="/tickets" end><Ticket size={18} /><span>All tickets</span></NavLink>
        <NavLink to="/tickets/new"><Plus size={18} /><span>Create ticket</span></NavLink>
        <NavLink to="/knowledge-base"><BookOpen size={18} /><span>Knowledge base</span></NavLink>
        {isStaff && <>
          <div className="nav-section-label">People &amp; insights</div>
          <NavLink to="/team"><Users size={18} /><span>Team directory</span></NavLink>
          <NavLink to="/customers"><UsersRound size={18} /><span>Customers</span></NavLink>
          <NavLink to="/reports"><BarChart3 size={18} /><span>Reports &amp; analytics</span></NavLink>
        </>}
        {isAdmin && <>
          <div className="nav-section-label">Administration</div>
          <NavLink to="/automations"><Bot size={18} /><span>Automation rules</span></NavLink>
          <NavLink to="/settings"><Building2 size={18} /><span>Workspace settings</span></NavLink>
        </>}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">
          <Link to="/profile" className="sidebar-profile-link" aria-label="Open your profile">
            <div className="avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <div className="profile-meta"><strong>{user?.name}</strong><span>{user?.role}</span></div>
          </Link>
          <button className="logout-button" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <div className="top-brand">HelpHub <span>{workspaceName}</span></div>
        <div className="top-actions">
          <div className="notification-wrap">
            <button type="button" className="notification-button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={showNotifications} onClick={() => {
              const next = !showNotifications;
              setShowNotifications(next);
              if (next) loadNotifications();
            }}>
              <Bell size={17} />{unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
            </button>
            {showNotifications && <section className="notification-popover" aria-label="Notifications">
              <div className="notification-heading"><strong>Notifications</strong><button type="button" className="text-link" disabled={!unread} onClick={markAllRead}>Mark all read</button></div>
              {notificationError && <p className="notification-error" role="alert">{notificationError}</p>}
              <div className="notification-items">
                {notifications.map(notification => <button type="button" key={notification._id} className={`notification-item${notification.readAt ? '' : ' unread'}`} onClick={() => openNotification(notification)}>
                  <span>{notification.message}</span><small>{notification.ticket?.title || 'Ticket'} · {new Date(notification.createdAt).toLocaleString()}</small>
                </button>)}
                {!notifications.length && !notificationError && <p className="muted notification-empty">You’re all caught up.</p>}
              </div>
            </section>}
          </div>
          <Link to="/profile" className="top-user top-user-link" aria-label="Open your profile"><div className="top-avatar"><LifeBuoy size={16} /></div><div><strong>{user?.name}</strong><span>{user?.role}</span></div></Link>
        </div>
      </header>
      {workspaceError && <div className="workspace-settings-error" role="alert">{workspaceError}</div>}
      <div className="page-content"><Outlet /></div>
    </main>
  </div>;
}
