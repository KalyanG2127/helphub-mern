import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';

const articles = [
  { category: 'Account access', title: 'Troubleshoot a sign-in or verification issue', summary: 'Quick checks when you cannot sign in or a verification code is delayed.', steps: ['Confirm that you are using the email address linked to your account.', 'Check spam and filtered folders before requesting another verification code.', 'If access is still blocked, create an Account ticket and include the exact error text. Never include your password or a verification code.'] },
  { category: 'Tickets', title: 'Write a support request that gets resolved faster', summary: 'What to include in a ticket and how to follow its progress.', steps: ['Use a short subject that names the affected feature.', 'Describe what you expected, what happened, and the steps that reproduce it.', 'Choose the closest category and priority. Follow replies and status changes from the ticket detail page.'] },
  { category: 'Tickets', title: 'Understand ticket status and assignment', summary: 'What Open, In Progress, Resolved and Closed mean.', steps: ['Open means the team has received the request.', 'In Progress means a support teammate is actively working on it.', 'Resolved means a fix or answer was provided. The requester can rate the resolution. Closed is available after resolution.'] },
  { category: 'Files', title: 'Attach a file to a support ticket', summary: 'Supported file formats and upload limits.', steps: ['Open the ticket and choose a PDF, PNG or JPEG file.', 'Each file must be 5 MB or smaller.', 'Do not attach passwords, access tokens, payment-card details or unrelated personal information.'] },
  { category: 'Billing', title: 'Find a missing invoice', summary: 'Checks to make before contacting billing support.', steps: ['Confirm the billing period and account you selected.', 'Check the billing contact’s email and any invoice notifications.', 'If the invoice is still missing, create a Billing ticket with the month and account name. Do not include full payment details.'] },
  { category: 'For support teams', title: 'Triage and assign a ticket', summary: 'A consistent first response helps the team manage requests.', steps: ['Review the description and category before assigning.', 'Set a clear owner and update the status when work begins.', 'Record important decisions in the ticket conversation so the requester and teammates can follow along.'] }
];
const categories = ['All topics', ...new Set(articles.map(article => article.category))];

export default function KnowledgeBase() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All topics');
  const visibleArticles = useMemo(() => articles.filter(article => {
    const matchesCategory = category === 'All topics' || article.category === category;
    const haystack = `${article.title} ${article.summary} ${article.steps.join(' ')}`.toLowerCase();
    return matchesCategory && haystack.includes(search.trim().toLowerCase());
  }), [category, search]);

  return <>
    <div className="page-heading feature-heading">
      <div><span className="eyebrow">HELP CENTER</span><h1>Knowledge base</h1><p className="muted">Practical answers for common support questions.</p></div>
      <span className="knowledge-icon"><BookOpen size={22} /></span>
    </div>
    <section className="panel knowledge-toolbar">
      <label className="search-box"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search guides and answers…" aria-label="Search knowledge base" /></label>
      <div className="topic-filters" aria-label="Knowledge base categories">
        {categories.map(value => <button key={value} className={category === value ? 'active' : ''} onClick={() => setCategory(value)}>{value}</button>)}
      </div>
    </section>
    <div className="knowledge-grid">
      {visibleArticles.map(article => <details className="panel knowledge-article" key={article.title}>
        <summary><span className="eyebrow">{article.category}</span><strong>{article.title}</strong><small>{article.summary}</small></summary>
        <ol>{article.steps.map(step => <li key={step}>{step}</li>)}</ol>
      </details>)}
      {!visibleArticles.length && <div className="panel empty-state"><strong>No matching guides</strong><p>Try a different search term or category.</p></div>}
    </div>
  </>;
}
