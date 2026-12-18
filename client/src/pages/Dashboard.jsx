import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlarmClock, ArrowRight, CheckCircle2, CircleAlert, Clock3, Plus, Ticket } from 'lucide-react';
import api from '../services/api';
import StatusPill from '../components/StatusPill';

const emptyStats = { total: 0, open: 0, progress: 0, resolved: 0, urgent: 0, overdue: 0 };

export default function Dashboard() {
  const [stats, setStats] = useState(emptyStats);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/tickets/dashboard/stats');
      setStats(data.stats);
      setRecent(data.recent);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, reloadKey]);

  const cards = [
    ['All tickets', stats.total, Ticket, 'blue'],
    ['Open', stats.open, CircleAlert, 'orange'],
    ['In progress', stats.progress, Clock3, 'purple'],
    ['Resolved', stats.resolved, CheckCircle2, 'green'],
    ['Overdue', stats.overdue, AlarmClock, 'orange']
  ];

  return <>
    <div className="page-heading">
      <div><span className="eyebrow">SUPPORT WORKSPACE</span><h1>Overview</h1><p className="muted">A clear view of your team's support requests.</p></div>
      <Link to="/tickets/new" className="primary-button"><Plus size={16} /> Create ticket</Link>
    </div>
    {error && <div className="alert" role="alert">{error}<button className="text-link" onClick={() => setReloadKey(key => key + 1)}>Try again</button></div>}
    <section className="metric-grid" aria-label="Ticket summary">
      {cards.map(([label, value, Icon, color]) => <div className="metric-card" key={label}>
        <div className={`metric-icon ${color}`}><Icon size={18} /></div>
        <div><span>{label}</span><strong>{loading ? '—' : value}</strong></div>
      </div>)}
    </section>
    <section className="panel recent-panel">
      <div className="panel-heading">
        <div><h3>Recently updated</h3><p className="muted">The latest activity across your tickets.</p></div>
        <Link className="text-link" to="/tickets">View all tickets <ArrowRight size={14} /></Link>
      </div>
      {loading ? <div className="loading-inline">Loading tickets…</div> : recent.length ? <div className="recent-list">
        {recent.map(ticket => <Link className="recent-row" to={`/tickets/${ticket._id}`} key={ticket._id}>
          <div className="recent-icon"><Ticket size={17} /></div>
          <div className="recent-description"><strong>{ticket.title}</strong><span>#{ticket._id.slice(-6).toUpperCase()} · {ticket.createdBy?.name || 'Unknown requester'}</span></div>
          <StatusPill value={ticket.status} />
          <time>{new Date(ticket.updatedAt).toLocaleDateString()}</time>
          <ArrowRight size={15} className="recent-arrow" />
        </Link>)}
      </div> : !error && <div className="empty-state"><div className="empty-icon"><Ticket size={22} /></div><strong>No tickets yet</strong><p>Create a ticket to start tracking a request.</p><Link to="/tickets/new" className="primary-button">Create ticket</Link></div>}
    </section>
    {!loading && <p className="urgent-note"><CircleAlert size={15} /> {stats.urgent} urgent {stats.urgent === 1 ? 'ticket needs' : 'tickets need'} attention.</p>}
  </>;
}
