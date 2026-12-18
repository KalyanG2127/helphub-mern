import { useEffect, useState } from 'react';
import { Download, Star, Ticket, Timer, UserRoundX } from 'lucide-react';
import api from '../services/api';

function Breakdown({ title, values, tone = 'blue' }) {
  const rows = Object.entries(values || {}).sort((left, right) => right[1] - left[1]);
  const max = Math.max(1, ...rows.map(([, count]) => count));
  return <section className="panel feature-card">
    <div className="panel-heading"><h3>{title}</h3></div>
    {rows.length ? <div className="bar-list">{rows.map(([label, count]) => <div className="bar-row" key={label}>
      <div><span>{label}</span><strong>{count}</strong></div>
      <div className="bar-track"><i className={`bar-fill ${tone}`} style={{ width: `${Math.max(3, count / max * 100)}%` }} /></div>
    </div>)}</div> : <p className="muted">No tickets to report yet.</p>}
  </section>;
}

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.get('/reports/summary')
      .then(({ data }) => setReport(data.report))
      .catch(err => setError(err.response?.data?.message || 'Could not load reports.'))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const { data } = await api.get('/tickets/export.csv', { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'helphub-tickets.csv';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not export ticket data.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <p className="muted">Loading reports…</p>;
  if (error && !report) return <div className="feature-alert" role="alert">{error}</div>;
  if (!report) return <div className="feature-alert" role="alert">Report data is unavailable.</div>;

  const maxDaily = Math.max(1, ...report.daily.map(day => day.count));
  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">WORKSPACE INSIGHTS</span><h1>Reports &amp; analytics</h1><p className="muted">Monitor ticket volume, service levels and team workload.</p></div>
      <button className="secondary-button" onClick={exportCsv} disabled={exporting}><Download size={15} />{exporting ? 'Exporting…' : 'Export CSV'}</button>
    </div>
    {error && <div className="feature-alert" role="alert">{error}</div>}
    <div className="feature-metrics">
      <div className="panel feature-metric"><span><Ticket size={17} />All tickets</span><strong>{report.total}</strong><small>Across the workspace</small></div>
      <div className="panel feature-metric"><span><Timer size={17} />Overdue</span><strong>{report.overdue}</strong><small>Active tickets past due</small></div>
      <div className="panel feature-metric"><span><UserRoundX size={17} />Unassigned</span><strong>{report.unassigned}</strong><small>Active tickets needing an owner</small></div>
      <div className="panel feature-metric"><span><Star size={17} />Satisfaction</span><strong>{report.satisfaction.count ? `${report.satisfaction.average.toFixed(1)} / 5` : '—'}</strong><small>{report.satisfaction.count} customer ratings</small></div>
    </div>
    <div className="feature-grid">
      <section className="panel feature-card">
        <div className="panel-heading"><div><h3>New tickets</h3><p className="muted">Last seven days</p></div></div>
        <div className="daily-chart" aria-label="New tickets by day">
          {report.daily.map(day => <div className="daily-column" key={day.date} title={`${day.count} tickets`}>
            <strong>{day.count}</strong><i style={{ height: `${Math.max(4, day.count / maxDaily * 100)}%` }} />
            <span>{new Date(`${day.date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' })}</span>
          </div>)}
        </div>
      </section>
      <Breakdown title="Ticket status" values={report.statuses} tone="green" />
      <Breakdown title="By priority" values={report.priorities} tone="orange" />
      <Breakdown title="By category" values={report.categories} tone="purple" />
      <section className="panel feature-card">
        <div className="panel-heading"><h3>Team workload</h3></div>
        {report.workload.length ? <div className="workload-list">{report.workload.map(item => <div className="workload-row" key={item._id}>
          <div className="avatar">{item.member?.name?.[0]?.toUpperCase() || '?'}</div>
          <div className="workload-person"><strong>{item.member?.name || 'Former team member'}</strong><span>{item.member?.role || 'Staff'} · {item.active} active</span></div>
          <strong className="workload-total">{item.assigned}</strong>
        </div>)}</div> : <p className="muted">No assigned tickets yet.</p>}
      </section>
    </div>
  </>;
}
