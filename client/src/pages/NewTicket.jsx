import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CircleHelp, Send } from 'lucide-react';
import api from '../services/api';

const initialForm = { title: '', description: '', category: 'Technical', priority: 'Medium', dueDate: '' };
const localToday = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function NewTicket() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [settingsWarning, setSettingsWarning] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get('/workspace/settings')
      .then(({ data }) => {
        if (active) setForm(current => ({ ...current, priority: data.settings.defaultPriority }));
      })
      .catch(err => {
        if (active) setSettingsWarning(err.response?.data?.message || 'Workspace defaults could not be loaded.');
      });
    return () => { active = false; };
  }, []);

  const change = event => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setError('');
  };

  const submit = async event => {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();
    if (title.length < 5 || description.length < 10) {
      setError('Add a title of at least 5 characters and a description of at least 10 characters.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/tickets', {
        ...form,
        title,
        description,
        dueDate: form.dueDate || null
      });
      navigate(`/tickets/${data.ticket._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create the ticket. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <>
    <div className="back-link"><Link to="/tickets"><ArrowLeft size={16} /> Back to tickets</Link></div>
    <div className="form-heading">
      <span className="eyebrow">SUPPORT REQUEST</span>
      <h1>Create a ticket</h1>
      <p className="muted">Share the details and the right person will follow up.</p>
    </div>
    <div className="new-ticket-layout">
      <form className="panel ticket-form" onSubmit={submit}>
        {error && <div className="alert" role="alert">{error}</div>}
        {settingsWarning && <div className="feature-alert" role="status">{settingsWarning} You can still choose a priority manually.</div>}
        <div className="form-section-heading"><span>01</span><div><strong>Request details</strong><small>Tell us what you need help with.</small></div></div>
        <label htmlFor="ticket-title">Subject <span className="required">*</span>
          <input id="ticket-title" name="title" value={form.title} onChange={change} minLength="5" maxLength="120" placeholder="Example: I can’t access my workspace" required />
          <small>{form.title.length}/120 characters</small>
        </label>
        <label htmlFor="ticket-description">Description <span className="required">*</span>
          <textarea id="ticket-description" name="description" value={form.description} onChange={change} minLength="10" maxLength="3000" rows="7" placeholder="Describe what happened, what you expected, and any steps to reproduce the issue…" required />
          <small>{form.description.length}/3000 characters. Avoid including passwords or sensitive information.</small>
        </label>
        <div className="form-row">
          <label htmlFor="ticket-category">Category
            <select id="ticket-category" name="category" value={form.category} onChange={change}>{['Technical', 'Billing', 'Account', 'General'].map(value => <option key={value}>{value}</option>)}</select>
          </label>
          <label htmlFor="ticket-priority">Priority
            <select id="ticket-priority" name="priority" value={form.priority} onChange={change}>{['Low', 'Medium', 'High', 'Urgent'].map(value => <option key={value}>{value}</option>)}</select>
          </label>
        </div>
        <label htmlFor="ticket-due-date">Due date <span className="optional">(optional)</span>
          <div className="input-with-icon"><CalendarDays size={16} /><input id="ticket-due-date" type="date" name="dueDate" value={form.dueDate} min={localToday()} onChange={change} /></div>
          <small>Only set a date if there is a specific deadline.</small>
        </label>
        <div className="form-actions"><Link to="/tickets" className="secondary-button">Cancel</Link><button className="primary-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit request'} <Send size={15} /></button></div>
      </form>
      <aside className="ticket-guidance">
        <div className="guidance-icon"><CircleHelp size={18} /></div>
        <h2>Help us help you</h2>
        <p>Clear details help the team resolve your request faster.</p>
        <ul><li>Include the page or feature involved.</li><li>Describe the steps that led to the issue.</li><li>Share what you expected to happen.</li></ul>
        <div className="guidance-note"><strong>What happens next?</strong><span>Your request will appear in your workspace, where you can follow updates and reply to the support team.</span></div>
      </aside>
    </div>
  </>;
}
