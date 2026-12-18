import { useCallback, useEffect, useState } from 'react';
import { Bot, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

const categories = ['Technical', 'Billing', 'Account', 'General'];
const initialForm = { name: '', category: 'Technical', assignedTo: '' };

export default function Automations() {
  const [rules, setRules] = useState([]);
  const [team, setTeam] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ruleResponse, teamResponse] = await Promise.all([api.get('/automations'), api.get('/directory/team')]);
      setRules(ruleResponse.data.rules);
      setTeam(teamResponse.data.team);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load automation rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createRule = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/automations', form);
      setForm(initialForm);
      setSuccess('Automation rule saved. New tickets in this category will be assigned automatically.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this rule.');
    } finally {
      setSaving(false);
    }
  };

  const toggleRule = async rule => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/automations/${rule._id}`, { enabled: !rule.enabled });
      setSuccess(`Rule ${rule.enabled ? 'paused' : 'enabled'}.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this rule.');
    }
  };

  const deleteRule = async rule => {
    if (!window.confirm(`Delete “${rule.name}”? Existing ticket assignments will not change.`)) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/automations/${rule._id}`);
      setSuccess('Automation rule deleted.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete this rule.');
    }
  };

  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">WORKFLOW TOOLS</span><h1>Automation rules</h1><p className="muted">Automatically assign new tickets by category.</p></div>
      <span className="knowledge-icon"><Bot size={22} /></span>
    </div>
    <div className="automation-note"><strong>How it works</strong><span>Each category can have one enabled rule. Rules apply only to new tickets; existing assignments are unchanged.</span></div>
    {error && <div className="feature-alert" role="alert">{error}</div>}
    {success && <div className="success-alert" role="status">{success}</div>}
    <div className="automation-layout">
      <form className="panel feature-card automation-form" onSubmit={createRule}>
        <div className="panel-heading"><h3>Create an assignment rule</h3></div>
        <label>Rule name<input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} minLength="3" maxLength="80" placeholder="Technical requests to the support team" required /></label>
        <label>Ticket category<select value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>Assign to<select value={form.assignedTo} onChange={event => setForm(current => ({ ...current, assignedTo: event.target.value }))} required>
          <option value="">Choose an agent or admin</option>
          {team.map(person => <option value={person._id} key={person._id}>{person.name} ({person.role})</option>)}
        </select></label>
        <button className="primary-button" disabled={saving || !team.length}><Plus size={15} />{saving ? 'Saving…' : 'Add rule'}</button>
      </form>
      <section className="panel feature-card">
        <div className="panel-heading"><div><h3>Configured rules</h3><p className="muted">{rules.filter(rule => rule.enabled).length} active</p></div></div>
        {loading ? <p className="muted">Loading rules…</p> : rules.length ? <div className="rule-list">{rules.map(rule => <article className="rule-row" key={rule._id}>
          <div className="rule-icon"><Bot size={18} /></div>
          <div className="rule-copy"><strong>{rule.name}</strong><span>{rule.category} tickets → {rule.assignedTo?.name || 'Unavailable staff member'}</span><small>{rule.assignedTo?.email || ''}</small></div>
          <button type="button" className={`rule-toggle ${rule.enabled ? 'enabled' : ''}`} aria-pressed={rule.enabled} onClick={() => toggleRule(rule)}>{rule.enabled ? 'Active' : 'Paused'}</button>
          <button type="button" className="table-icon-button" aria-label={`Delete ${rule.name}`} onClick={() => deleteRule(rule)}><Trash2 size={15} /></button>
        </article>)}</div> : <div className="empty-state"><strong>No rules yet</strong><p>New tickets stay unassigned until a rule is added or an agent assigns them.</p></div>}
      </section>
    </div>
  </>;
}
