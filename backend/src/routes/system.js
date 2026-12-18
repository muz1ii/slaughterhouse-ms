const router = require('express').Router();
const db = require('../db');
const cfg = require('../config');
const { write } = require('../middleware/route');
const { ADM } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { seedDemoData } = require('../services/setup');

router.post('/reset', ...write(ADM, async ({ log }) => {
  if (cfg.PROD && !cfg.ALLOW_RESET) throw httpError(403, 'Data reset is disabled on the live site');
  await seedDemoData();
  log('Reset demo data');
}));

module.exports = router;
