import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import api from '../services/api';

export default function WorkspaceSettings() {
  const [settings, setSettings] = useState({ workspaceName: '', defaultPriority: 'Medium' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.get('/workspace/settings')
      .then(({ data }) => setSettings({ workspaceName: data.settings.workspaceName, defaultPriority: data.settings.defaultPriority }))
      .catch(err => setError(err.response?.data?.message || 'Could not load workspace settings.'))
      .finally(() => setLoading(false));
  }, []);

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.patch('/workspace/settings', settings);
      setSettings({ workspaceName: data.settings.workspaceName, defaultPriority: data.settings.defaultPriority });
      setSuccess('Workspace settings saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save workspace settings.');
    } finally {
      setSaving(false);
    }
  };

  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">ADMINISTRATION</span><h1>Workspace settings</h1><p className="muted">Set workspace identity and defaults for new requests.</p></div>
      <span className="knowledge-icon"><Building2 size={22} /></span>
    </div>
    {error && <div className="feature-alert" role="alert">{error}</div>}
    {success && <div className="success-alert" role="status">{success}</div>}
    <form className="panel feature-card settings-form" onSubmit={save}>
      <div className="panel-heading"><h3>Workspace preferences</h3></div>
      {loading ? <p className="muted">Loading settings…</p> : <>
        <label>Workspace name<input value={settings.workspaceName} onChange={event => setSettings(current => ({ ...current, workspaceName: event.target.value }))} minLength="2" maxLength="60" required /></label>
        <small className="muted">Shown in the HelpHub navigation for signed-in members.</small>
        <label>Default ticket priority<select value={settings.defaultPriority} onChange={event => setSettings(current => ({ ...current, defaultPriority: event.target.value }))}>{['Low', 'Medium', 'High', 'Urgent'].map(value => <option key={value}>{value}</option>)}</select></label>
        <small className="muted">Used as the initial priority for new tickets. Requesters can still choose a different priority.</small>
        <button className="primary-button" disabled={saving}><Save size={15} />{saving ? 'Saving…' : 'Save settings'}</button>
      </>}
    </form>
  </>;
}
