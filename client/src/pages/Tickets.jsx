import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Search, Ticket as TicketIcon, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';
import { getSlaState } from '../utils/sla';

const initialPagination = { page: 1, pages: 1, total: 0 };
const formatDate = value => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));

export default function Tickets() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(initialPagination);
  const [filters, setFilters] = useState({ search: '', status: 'All', priority: params.get('priority') || 'All' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);
  const [agents, setAgents] = useState([]);
  const [bulkField, setBulkField] = useState('status');
  const [bulkValue, setBulkValue] = useState('In Progress');
  const [bulkBusy, setBulkBusy] = useState(false);
  const isStaff = ['agent', 'admin'].includes(user?.role);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/tickets', {
          params: { ...filters, page, limit: 10 },
          signal: controller.signal
        });
        setItems(data.tickets);
        setPagination(data.pagination);
      } catch (requestError) {
        if (requestError.name === 'CanceledError') return;
        setItems([]);
        setPagination(initialPagination);
        setError(requestError.response?.data?.message || 'Could not load tickets. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page, reload]);

  useEffect(() => {
    if (!isStaff) return;
    api.get('/tickets/agents')
      .then(({ data }) => setAgents(data.agents))
      .catch(requestError => setError(requestError.response?.data?.message || 'Could not load the support team.'));
  }, [isStaff]);

  const updateFilter = (key, value) => {
    setFilters(current => ({ ...current, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setFilters({ search: '', status: 'All', priority: 'All' });
    setPage(1);
  };
  const selectCurrentPage = event => {
    const pageIds = items.map(ticket => ticket._id);
    setSelectedIds(current => event.target.checked
      ? [...new Set([...current, ...pageIds])]
      : current.filter(id => !pageIds.includes(id)));
  };
  const applyBulkUpdate = async () => {
    setBulkBusy(true);
    setError('');
    try {
      const updates = { [bulkField]: bulkField === 'assignedTo' ? bulkValue || null : bulkValue };
      await api.post('/tickets/bulk', { ticketIds: selectedIds, updates });
      setSelectedIds([]);
      setReload(current => current + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Bulk update failed.');
    } finally {
      setBulkBusy(false);
    }
  };
  const exportCsv = async () => {
    try {
      const { data } = await api.get('/tickets/export.csv', { params: filters, responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'helphub-tickets.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not export tickets.');
    }
  };

  return <>
    <div className="page-heading">
      <div><span className="eyebrow">SUPPORT WORKSPACE / REQUESTS</span><h1>{isStaff ? 'Ticket queue' : 'My tickets'}</h1><p className="muted">{isStaff ? 'Triage incoming requests and keep every conversation moving.' : 'Track your requests and follow every update.'}</p></div>
      <Link to="/tickets/new" className="primary-button"><Plus size={16} /> Create ticket</Link>
    </div>
    <section className="panel tickets-panel">
      <div className="tickets-toolbar">
        <div><h2>{loading ? 'Tickets' : `${pagination.total} ${pagination.total === 1 ? 'ticket' : 'tickets'}`}</h2><p className="muted">Search and filter requests by status or priority.</p></div>
        <div className="filters">
          <label className="search-box"><Search size={16} /><input aria-label="Search tickets" placeholder="Search by subject or details" value={filters.search} onChange={event => updateFilter('search', event.target.value)} /></label>
          <label className="select-filter"><span>Status</span><select aria-label="Filter by status" value={filters.status} onChange={event => updateFilter('status', event.target.value)}><option>All</option>{['Open', 'In Progress', 'Resolved', 'Closed'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="select-filter"><span>Priority</span><select aria-label="Filter by priority" value={filters.priority} onChange={event => updateFilter('priority', event.target.value)}><option>All</option>{['Low', 'Medium', 'High', 'Urgent'].map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
      </div>
      {isStaff && <div className="ticket-actions-bar">
        <div className="bulk-controls">
          <strong>{selectedIds.length} selected</strong>
          <select aria-label="Bulk update field" value={bulkField} onChange={event => {
            const field = event.target.value;
            setBulkField(field);
            setBulkValue(field === 'status' ? 'In Progress' : agents[0]?._id || '');
          }}>
            <option value="status">Set status</option><option value="assignedTo">Assign to</option>
          </select>
          {bulkField === 'status'
            ? <select aria-label="Bulk ticket status" value={bulkValue} onChange={event => setBulkValue(event.target.value)}>{['Open', 'In Progress', 'Resolved', 'Closed'].map(status => <option key={status}>{status}</option>)}</select>
            : <select aria-label="Bulk ticket assignee" value={bulkValue} onChange={event => setBulkValue(event.target.value)}><option value="">Unassigned</option>{agents.map(agent => <option key={agent._id} value={agent._id}>{agent.name}</option>)}</select>}
          <button className="secondary-button" disabled={!selectedIds.length || bulkBusy} onClick={applyBulkUpdate}>{bulkBusy ? 'Updating…' : 'Apply'}</button>
        </div>
        <button className="secondary-button" onClick={exportCsv}><ArrowDownToLine size={14} /> Export CSV</button>
      </div>}
      {error && <div className="alert" role="alert">{error}<button className="text-link" onClick={() => setReload(current => current + 1)}>Retry</button></div>}
      <div className="table-wrap">
        <table>
          <thead><tr>{isStaff && <th><input type="checkbox" aria-label="Select all tickets on this page" checked={items.length > 0 && items.every(ticket => selectedIds.includes(ticket._id))} onChange={selectCurrentPage} /></th>}<th>Request</th>{isStaff && <th>Requester</th>}<th>Category</th><th>Priority</th><th>Status</th>{isStaff && <><th>Assignee</th><th>SLA</th></>}<th>Updated</th><th aria-label="Open ticket" /></tr></thead>
          <tbody>{items.map(ticket => <tr key={ticket._id}>
            {isStaff && <td><input type="checkbox" aria-label={`Select ${ticket.title}`} checked={selectedIds.includes(ticket._id)} onChange={event => setSelectedIds(current => event.target.checked ? [...current, ticket._id] : current.filter(id => id !== ticket._id))} /></td>}
            <td><Link className="table-title" to={`/tickets/${ticket._id}`}>{ticket.title}</Link><span className="table-sub">#{ticket._id.slice(-6).toUpperCase()}</span></td>
            {isStaff && <td>{ticket.createdBy?.name || 'Unknown'}</td>}
            <td>{ticket.category}</td>
            <td><span className="priority-label"><i className={`priority-dot priority-${ticket.priority.toLowerCase()}`} />{ticket.priority}</span></td>
            <td><StatusPill value={ticket.status} /></td>
            {isStaff && <><td>{ticket.assignedTo?.name || <span className="unassigned-label">Unassigned</span>}</td><td><span className={`sla-pill sla-${getSlaState(ticket).tone}`}>{getSlaState(ticket).label}</span></td></>}
            <td className="date-cell">{formatDate(ticket.updatedAt)}</td>
            <td><Link className="icon-button" to={`/tickets/${ticket._id}`} aria-label={`Open ${ticket.title}`}><ArrowUpRight size={16} /></Link></td>
          </tr>)}</tbody>
        </table>
        {loading && <div className="loading-inline">Loading your ticket queue…</div>}
        {!loading && !error && !items.length && <div className="empty-state compact">
          <div className="empty-icon"><TicketIcon size={22} /></div><strong>{filters.search || filters.status !== 'All' || filters.priority !== 'All' ? 'No matching tickets' : 'No tickets yet'}</strong>
          <p>{filters.search || filters.status !== 'All' || filters.priority !== 'All' ? 'Try adjusting your filters.' : 'Create a request and it will appear here.'}</p>
          {(filters.search || filters.status !== 'All' || filters.priority !== 'All') ? <button className="secondary-button" onClick={clearFilters}><X size={14} /> Clear filters</button> : <Link to="/tickets/new" className="primary-button">Create ticket</Link>}
        </div>}
      </div>
      <div className="pagination">
        <span>Showing {pagination.total ? (page - 1) * 10 + 1 : 0}–{Math.min(page * 10, pagination.total)} of {pagination.total}</span>
        <div><button aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}><ChevronLeft size={16} /></button><span>Page {pagination.page || 1} of {Math.max(pagination.pages || 1, 1)}</span><button aria-label="Next page" disabled={page >= (pagination.pages || 1) || loading} onClick={() => setPage(current => current + 1)}><ChevronRight size={16} /></button></div>
      </div>
    </section>
  </>;
}
