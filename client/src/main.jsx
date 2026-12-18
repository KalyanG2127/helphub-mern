import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes, Link } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import NewTicket from './pages/NewTicket';
import Profile from './pages/Profile';
import Reports from './pages/Reports';
import KnowledgeBase from './pages/KnowledgeBase';
import TeamDirectory from './pages/TeamDirectory';
import CustomerDirectory from './pages/CustomerDirectory';
import Automations from './pages/Automations';
import WorkspaceSettings from './pages/WorkspaceSettings';
import TicketDetail from './pages/TicketDetail';
import Tickets from './pages/Tickets';
import './styles.css';
import './support.css';
import './features.css';

function NotFound() {
  return <main className="not-found">
    <span className="eyebrow">404 · PAGE NOT FOUND</span>
    <h1>We couldn't find that page.</h1>
    <p className="muted">The link may be incorrect, or the page may have moved.</p>
    <Link to="/" className="primary-button">Go to dashboard</Link>
  </main>;
}

function App() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<Auth />} />
    <Route path="/register" element={<Auth mode="register" />} />
    <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/tickets" element={<Tickets />} />
      <Route path="/tickets/new" element={<NewTicket />} />
      <Route path="/tickets/:id" element={<TicketDetail />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/knowledge-base" element={<KnowledgeBase />} />
      <Route path="/team" element={<ProtectedRoute roles={['agent', 'admin']}><TeamDirectory /></ProtectedRoute>} />
      <Route path="/customers" element={<ProtectedRoute roles={['agent', 'admin']}><CustomerDirectory /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute roles={['agent', 'admin']}><Reports /></ProtectedRoute>} />
      <Route path="/automations" element={<ProtectedRoute roles={['admin']}><Automations /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute roles={['admin']}><WorkspaceSettings /></ProtectedRoute>} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes></BrowserRouter></AuthProvider>;
}

ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
