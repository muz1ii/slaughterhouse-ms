const { TZ_OFFSET } = require('../config');

const shifted = (ms = Date.now()) => new Date(ms + TZ_OFFSET * 60000);
const today = () => shifted().toISOString().slice(0, 10);
const daysAgo = n => shifted(Date.now() - n * 864e5).toISOString().slice(0, 10);
const monthStart = () => today().slice(0, 8) + '01';

module.exports = { today, daysAgo, monthStart };
