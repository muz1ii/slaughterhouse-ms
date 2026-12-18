const path = require('path');
const fs = require('fs');
const express = require('express');
const cfg = require('./config');
const db = require('./db');
const { init } = require('./services/setup');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=15552000' });
  const o = req.headers.origin;
  if (o && cfg.ORIGINS.includes(o)) {
    res.set({ 'Access-Control-Allow-Origin': o, Vary: 'Origin', 'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Max-Age': '7200' });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Works even when the database is down, so you can check the deployment
app.get('/api/health', (req, res) => res.json({ ok: true, db: db.name, time: new Date().toISOString() }));

app.use('/api', async (req, res, next) => {
  try { await init(); next(); }
  catch (e) { console.error(e); res.status(500).json({ error: 'Server is not configured correctly' }); }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/livestock', require('./routes/livestock'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/slaughter', require('./routes/slaughter'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/audit', require('./routes/audit'));
app.use('/api', require('./routes/reports'));
app.use('/api', require('./routes/system'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Local / single-server run: also serve the built React app
const dist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (!process.env.VERCEL && fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', setHeaders: (res, p) => { if (p.endsWith('index.html')) res.set('Cache-Control', 'no-cache'); } }));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((e, req, res, next) => {
  if (e.status) return res.status(e.status).json({ error: e.message });
  if (e.type === 'entity.parse.failed' || e.type === 'entity.too.large') return res.status(400).json({ error: 'Invalid request' });
  console.error(e);
  res.status(500).json({ error: 'Server error' });
});

module.exports = app;
module.exports.close = () => db.close();
