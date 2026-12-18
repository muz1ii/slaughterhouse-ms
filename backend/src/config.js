const path = require('path');

// Local development reads backend/.env. On Vercel the variables come from the dashboard.
if (!process.env.VERCEL && !process.env.SKIP_ENV_FILE) {
  try { process.loadEnvFile(path.join(__dirname, '..', '.env')); }
  catch (e) { if (e.code !== 'ENOENT') console.error('Could not read .env:', e.message); }
}

const env = process.env;
const PROD = env.NODE_ENV === 'production' || !!env.VERCEL;

if (PROD && (env.JWT_SECRET || '').length < 24) {
  throw new Error('Set JWT_SECRET (at least 24 characters)');
}

module.exports = {
  PROD,
  PORT: env.PORT || 3000,
  SECRET: env.JWT_SECRET || 'dev-only-change-me',
  MONGODB_URI: env.MONGODB_URI || '',
  DB_NAME: env.MONGODB_DB || 'slaughterhouse',
  ORIGINS: (env.FRONTEND_ORIGIN || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean),
  // minutes ahead of UTC used for "today" (Pakistan = 300)
  TZ_OFFSET: Number(env.TZ_OFFSET_MINUTES ?? 300),
  ALLOW_RESET: env.ALLOW_RESET === 'true',
  SEED_DEMO: env.SEED_DEMO !== 'false',
  password(key, fallback) {
    const v = env[key];
    if (PROD && (v || '').length < 10) throw new Error(`Set ${key} (at least 10 characters)`);
    return v || fallback;
  },
};
