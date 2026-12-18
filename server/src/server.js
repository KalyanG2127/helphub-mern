import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import automationRoutes from './routes/automationRoutes.js';
import directoryRoutes from './routes/directoryRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();
app.use(helmet());
const clientOrigins = process.env.CLIENT_URL?.split(',') || [
  process.env.RENDER_EXTERNAL_URL,
  'https://localhost:5173',
  'https://localhost:5174',
  'https://127.0.0.1:5173',
  'https://127.0.0.1:5174',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174'
].filter(Boolean);
app.use(cors({ origin: clientOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', service: 'HelpHub API' }));
app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/automations', automationRoutes);
app.use('/api/directory', directoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/workspace', workspaceRoutes);
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), error => {
      if (error) next(error);
    });
  });
}
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB().then(() => app.listen(port, () => console.log(`HelpHub API listening on ${port}`)))
  .catch(error => { console.error('Startup failed:', error.message); process.exit(1); });
