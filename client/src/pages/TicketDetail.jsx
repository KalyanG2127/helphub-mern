import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowLeft, CalendarDays, Paperclip, Send, Star, Trash2, UserRound, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';
import { getSlaState } from '../utils/sla';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [ratingChoice, setRatingChoice] = useState(0);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [agents, setAgents] = useState([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const staff = ['agent', 'admin'].includes(user?.role);
  const owner = ticket?.createdBy?._id === user?.id || ticket?.createdBy?.id === user?.id;
  const canDelete = user?.role === 'admin' || owner;

  const loadTicket = useCallback(async () => {
    try {
      const { data } = await api.get(`/tickets/${id}`);
      setTicket(data.ticket);
      setComments(data.comments);
      setHistory(data.history || []);
      const { data: attachmentData } = await api.get(`/tickets/${id}/attachments`);
      setAttachments(attachmentData.attachments);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load ticket.');
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
    if (staff) {
      api.get('/tickets/agents')
        .then(({ data }) => setAgents(data.agents))
        .catch(err => setError(err.response?.data?.message || 'Could not load the support team.'));
    }
  }, [id, loadTicket, staff]);

  const updateTicket = async values => {
    try {
      const { data } = await api.patch(`/tickets/${id}`, values);
      setTicket(data.ticket);
      await loadTicket();
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Ticket update failed.');
    }
  };

  const submitRating = async () => {
    if (!ratingChoice) return;
    setRatingBusy(true);
    try {
      const { data } = await api.post(`/tickets/${id}/rating`, { rating: ratingChoice });
      setTicket(current => ({ ...current, rating: data.ticket.rating, ratedAt: data.ticket.ratedAt }));
      await loadTicket();
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your rating.');
    } finally {
      setRatingBusy(false);
    }
  };

  const addComment = async event => {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/tickets/${id}/comments`, { body });
      setComments(current => [...current, data.comment]);
      setBody('');
      await loadTicket();
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add comment.');
    } finally {
      setBusy(false);
    }
  };

  const uploadAttachment = async event => {
    event.preventDefault();
    if (!attachmentFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', attachmentFile);
      const { data } = await api.post(`/tickets/${id}/attachments`, formData);
      setAttachments(current => [...current, data.attachment]);
      setAttachmentFile(null);
      event.target.reset();
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload the attachment.');
    } finally {
      setUploading(false);
    }
  };

  const downloadAttachment = async attachment => {
    try {
      const { data } = await api.get(`/tickets/${id}/attachments/${attachment.id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not download the attachment.');
    }
  };

  const removeAttachment = async attachment => {
    try {
      await api.delete(`/tickets/${id}/attachments/${attachment.id}`);
      setAttachments(current => current.filter(item => item.id !== attachment.id));
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove the attachment.');
    }
  };

  const deleteTicket = async () => {
    if (!window.confirm('Delete this ticket, its conversation, activity, attachments, and notifications?')) return;
    try {
      await api.delete(`/tickets/${id}`);
      navigate('/tickets');
    } catch (err) {
      setError(err.response?.data?.message || 'Ticket deletion failed.');
    }
  };

  if (!ticket) {
    return <><div className="back-link"><Link to="/tickets"><ArrowLeft size={16} /> Back to tickets</Link></div>
      {error ? <div className="alert" role="alert">{error}</div> : <div className="loading-screen">Loading ticket…</div>}
    </>;
  }

  return <>
    <div className="back-link"><Link to="/tickets"><ArrowLeft size={16} /> Back to tickets</Link></div>
    {error && <div className="alert" role="alert">{error}</div>}
    <div className="detail-heading">
      <div><span className="eyebrow">TICKET #{ticket._id.slice(-6).toUpperCase()}</span><h1>{ticket.title}</h1>
        <div className="detail-meta"><span>Created by {ticket.createdBy?.name}</span><span>·</span><span>{new Date(ticket.createdAt).toLocaleString()}</span></div>
      </div>
      {canDelete && <button className="danger-button" onClick={deleteTicket}><Trash2 size={16} /> Delete</button>}
    </div>
    <div className="detail-grid">
      <section className="panel detail-main">
        <div className="panel-heading"><h3>Issue description</h3><StatusPill value={ticket.status} /></div>
        <p className="description-text">{ticket.description}</p>
        <div className="detail-tags"><span>{ticket.category}</span><span className="priority-label"><i className={`priority-dot priority-${ticket.priority.toLowerCase()}`} />{ticket.priority} priority</span></div>
        <div className="section-divider" />
        {!staff && owner && ['Resolved', 'Closed'].includes(ticket.status) && <div className="rating-panel">
          <h3>How was your support?</h3>
          {ticket.rating
            ? <p className="muted">Thanks for rating this resolution {ticket.rating} out of 5.</p>
            : <>
              <p className="muted">Your feedback helps the team improve.</p>
              <div className="rating-stars" role="group" aria-label="Rate your support experience">
                {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" aria-label={`${value} star${value === 1 ? '' : 's'}`} aria-pressed={ratingChoice === value} onClick={() => setRatingChoice(value)}><Star size={20} fill={value <= ratingChoice ? 'currentColor' : 'none'} /></button>)}
              </div>
              <button className="secondary-button" disabled={!ratingChoice || ratingBusy} onClick={submitRating}>{ratingBusy ? 'Submitting…' : 'Submit rating'}</button>
            </>}
        </div>}
        {staff && ticket.rating && <div className="rating-panel"><h3>Customer rating</h3><p className="muted">{ticket.rating} out of 5 stars</p></div>}
        <div className="section-divider" />
        <div className="attachment-heading"><h3>Attachments <span>{attachments.length}</span></h3><small>PDF, PNG, or JPEG · up to 5 MB each</small></div>
        <form className="attachment-form" onSubmit={uploadAttachment}>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={event => setAttachmentFile(event.target.files?.[0] || null)} />
          <button className="secondary-button" disabled={uploading || !attachmentFile}><Paperclip size={14} />{uploading ? 'Uploading…' : 'Attach file'}</button>
        </form>
        <div className="attachment-list">
          {attachments.map(attachment => <div className="attachment-row" key={attachment.id}>
            <div><Paperclip size={15} /><span><strong>{attachment.name}</strong><small>{(attachment.size / 1024).toFixed(0)} KB · {new Date(attachment.uploadedAt).toLocaleDateString()}</small></span></div>
            <button type="button" className="icon-button" aria-label={`Download ${attachment.name}`} onClick={() => downloadAttachment(attachment)}><ArrowDownToLine size={15} /></button>
            {(staff || attachment.uploaderId === user?.id) && <button type="button" className="icon-button" aria-label={`Remove ${attachment.name}`} onClick={() => removeAttachment(attachment)}><X size={15} /></button>}
          </div>)}
          {!attachments.length && <p className="muted">No files attached.</p>}
        </div>
        <div className="section-divider" />
        <h3 className="comments-title">Activity <span>{history.length}</span></h3>
        <div className="activity-list">
          {history.map(event => {
            const descriptions = {
              created: 'created this ticket',
              details_changed: `updated ticket details (${event.to})`,
              status_changed: `changed status from ${event.from} to ${event.to}`,
              assignment_changed: `changed assignment from ${event.from} to ${event.to}`,
              automation_assigned: `triggered an automation that assigned this ticket to ${event.to}`,
              priority_changed: `changed priority from ${event.from} to ${event.to}`,
              due_date_changed: `changed the due date${event.to ? ` to ${new Date(event.to).toLocaleDateString()}` : ' and removed it'}`,
              comment_added: 'added a reply',
              attachment_added: `attached ${event.to}`,
              attachment_removed: `removed ${event.from}`,
              rated: `rated this resolution ${event.to} out of 5`
            };
            return <div className="activity-item" key={event._id}>
              <span className="activity-dot" />
              <div><p><strong>{event.actor?.name || 'A team member'}</strong> {descriptions[event.action] || 'updated this ticket'}</p><time>{new Date(event.createdAt).toLocaleString()}</time></div>
            </div>;
          })}
          {!history.length && <p className="muted">No activity has been recorded for this ticket yet.</p>}
        </div>
        <div className="section-divider" />
        <h3 className="comments-title">Conversation <span>{comments.length}</span></h3>
        <div className="comments-list">
          {comments.map(comment => <div className="comment" key={comment._id}>
            <div className="avatar small">{comment.author?.name?.[0]?.toUpperCase()}</div>
            <div><div className="comment-meta"><strong>{comment.author?.name}</strong><span>{comment.author?.role} · {new Date(comment.createdAt).toLocaleString()}</span></div><p>{comment.body}</p></div>
          </div>)}
          {!comments.length && <p className="muted">No replies yet. Add the first update below.</p>}
        </div>
        <form className="comment-form" onSubmit={addComment}>
          <textarea value={body} onChange={event => setBody(event.target.value)} placeholder="Write a reply or add an update…" rows="3" maxLength="1500" />
          <div><small>Be clear and constructive.</small><button className="primary-button" disabled={busy || !body.trim()}>{busy ? 'Sending…' : 'Send reply'} <Send size={15} /></button></div>
        </form>
      </section>
      <aside className="panel properties">
        <h3>Ticket properties</h3>
        <label>Status{staff ? <select value={ticket.status} onChange={event => updateTicket({ status: event.target.value })}>{['Open', 'In Progress', 'Resolved', 'Closed'].map(value => <option key={value} disabled={value === 'Closed' && !['Resolved', 'Closed'].includes(ticket.status)}>{value}</option>)}</select> : <StatusPill value={ticket.status} />}</label>
        {staff && <p className="property-help">Agents and admins update this status after handling the request. Choosing Resolved records who resolved it and when.</p>}
        {['Resolved', 'Closed'].includes(ticket.status) && <div className="resolution-note">
          <strong>Resolved by {ticket.resolvedBy?.name || 'not recorded'}</strong>
          <span>{ticket.resolvedAt ? new Date(ticket.resolvedAt).toLocaleString() : 'No resolver was recorded for this earlier ticket.'}</span>
        </div>}
        <div className={`sla-detail sla-${getSlaState(ticket).tone}`}>
          <strong>{getSlaState(ticket).label}</strong>
          {ticket.dueDate && <span>Due {new Date(ticket.dueDate).toLocaleString()}</span>}
        </div>
        <label>Priority{staff ? <select value={ticket.priority} onChange={event => updateTicket({ priority: event.target.value })}>{['Low', 'Medium', 'High', 'Urgent'].map(value => <option key={value}>{value}</option>)}</select> : <span>{ticket.priority}</span>}</label>
        <label>Assigned to{staff ? <select value={ticket.assignedTo?._id || ''} onChange={event => updateTicket({ assignedTo: event.target.value || null })}><option value="">Unassigned</option>{agents.map(agent => <option key={agent._id} value={agent._id}>{agent.name} ({agent.role})</option>)}</select> : <span>{ticket.assignedTo?.name || 'Unassigned'}</span>}</label>
        <div className="property-note"><UserRound size={16} /><span>Updates are visible to everyone with access to this ticket.</span></div>
        {ticket.dueDate && <div className="property-date"><CalendarDays size={16} /> Due {new Date(ticket.dueDate).toLocaleDateString()}</div>}
        <div className="property-date"><CalendarDays size={16} /> Updated {new Date(ticket.updatedAt).toLocaleDateString()}</div>
      </aside>
    </div>
  </>;
}
