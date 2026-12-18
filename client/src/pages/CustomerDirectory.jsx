import { useEffect, useMemo, useState } from 'react';
import { Search, UsersRound } from 'lucide-react';
import api from '../services/api';

export default function CustomerDirectory() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/directory/customers')
      .then(({ data }) => setCustomers(data.customers))
      .catch(err => setError(err.response?.data?.message || 'Could not load the customer directory.'))
      .finally(() => setLoading(false));
  }, []);
  const visibleCustomers = useMemo(() => customers.filter(customer => `${customer.name} ${customer.email} ${customer.department || ''}`.toLowerCase().includes(search.trim().toLowerCase())), [customers, search]);

  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">PEOPLE</span><h1>Customer directory</h1><p className="muted">Requesters, ticket history and recent activity.</p></div>
      <span className="knowledge-icon"><UsersRound size={22} /></span>
    </div>
    <section className="panel directory-toolbar">
      <label className="search-box"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or email…" aria-label="Search customers" /></label>
      <span className="muted">Showing up to 200 requesters</span>
    </section>
    {error && <div className="feature-alert" role="alert">{error}</div>}
    <section className="panel table-panel">
      {loading ? <div className="empty-state"><p className="muted">Loading customers…</p></div> : <div className="table-wrap">
        <table className="route-table feature-table">
          <thead><tr><th>Requester</th><th>Department</th><th>Total tickets</th><th>Active</th><th>Resolved</th><th>Last activity</th></tr></thead>
          <tbody>{visibleCustomers.map(customer => <tr key={customer._id}>
            <td><div className="customer-name"><strong>{customer.name}</strong><a href={`mailto:${customer.email}`}>{customer.email}</a></div></td>
            <td>{customer.department || '—'}</td>
            <td>{customer.activity.tickets}</td>
            <td>{customer.activity.open}</td>
            <td>{customer.activity.resolved}</td>
            <td>{customer.activity.lastActivity ? new Date(customer.activity.lastActivity).toLocaleDateString() : 'No activity'}</td>
          </tr>)}</tbody>
        </table>
        {!visibleCustomers.length && <div className="empty-state"><strong>No customers found</strong><p>Try another search or check back after a requester registers.</p></div>}
      </div>}
    </section>
  </>;
}
