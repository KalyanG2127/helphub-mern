import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const saveProfile = async event => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await updateProfile({ name, email, phone, department, jobTitle });
      setMessage('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your profile.');
    } finally {
      setBusy(false);
    }
  };

  return <>
    <div className="page-heading">
      <div><span className="eyebrow">ACCOUNT</span><h1>Your profile</h1><p className="muted">Manage your contact and team details.</p></div>
    </div>
    {error && <div className="alert" role="alert">{error}</div>}
    {message && <div className="success-alert" role="status">{message}</div>}
    <section className="panel profile-panel">
      <div className="profile-summary">
        <div className="profile-avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
        <div><strong>{user?.name}</strong><span>{user?.role} account</span></div>
      </div>
      <form className="profile-form" onSubmit={saveProfile}>
        <label>Full name<input required minLength="2" maxLength="60" value={name} onChange={event => setName(event.target.value)} /></label>
        <label>Email address<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
        <div className="profile-form-grid">
          <label>Phone number<input type="tel" autoComplete="tel" maxLength="30" value={phone} onChange={event => setPhone(event.target.value)} placeholder="Optional" /></label>
          <label>Department<input maxLength="80" value={department} onChange={event => setDepartment(event.target.value)} placeholder="Optional" /></label>
          <label>Job title<input maxLength="80" value={jobTitle} onChange={event => setJobTitle(event.target.value)} placeholder="Optional" /></label>
        </div>
        <div className="profile-role"><span>Account role</span><strong>{user?.role}</strong><small>Contact an administrator if your role needs to change.</small></div>
        {user?.createdAt && <div className="profile-role"><span>Member since</span><strong>{new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</strong></div>}
        <div className="form-actions"><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </section>
  </>;
}
