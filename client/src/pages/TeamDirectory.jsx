import { useEffect, useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api from '../services/api';

export default function TeamDirectory() {
  const [team, setTeam] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/directory/team')
      .then(({ data }) => setTeam(data.team))
      .catch(err => setError(err.response?.data?.message || 'Could not load the team directory.'))
      .finally(() => setLoading(false));
  }, []);
  const visibleTeam = useMemo(() => team.filter(person => `${person.name} ${person.email} ${person.role} ${person.department || ''}`.toLowerCase().includes(search.trim().toLowerCase())), [team, search]);

  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">PEOPLE</span><h1>Team directory</h1><p className="muted">Support teammates and their current ticket workload.</p></div>
      <span className="knowledge-icon"><Users size={22} /></span>
    </div>
    <section className="panel directory-toolbar">
      <label className="search-box"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, email or role…" aria-label="Search team" /></label>
      <span className="muted">{team.length} staff members</span>
    </section>
    {error && <div className="feature-alert" role="alert">{error}</div>}
    {loading ? <p className="muted">Loading team…</p> : <div className="directory-grid">
      {visibleTeam.map(person => <article className="panel directory-card" key={person._id}>
        <div className="directory-person">
          <div className="profile-avatar">{person.name?.[0]?.toUpperCase()}</div>
          <div><strong>{person.name}</strong><span>{person.jobTitle || person.role}</span></div>
          <span className={`role-chip ${person.role}`}>{person.role}</span>
        </div>
        <a href={`mailto:${person.email}`} className="directory-email">{person.email}</a>
        <div className="directory-stats">
          <div><strong>{person.workload.assigned}</strong><span>Assigned</span></div>
          <div><strong>{person.workload.active}</strong><span>Active</span></div>
          <div><strong>{person.workload.resolved}</strong><span>Resolved</span></div>
        </div>
        {person.department && <small className="muted">{person.department}</small>}
      </article>)}
      {!visibleTeam.length && !error && <div className="panel empty-state"><strong>No team members found</strong><p>Try another search.</p></div>}
    </div>}
  </>;
}
