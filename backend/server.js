const app = require('./src/app');
const { PORT, PROD } = require('./src/config');
const db = require('./src/db');

app.listen(PORT, () => {
  console.log(`Running on http://localhost:${PORT} (database: ${db.name}${db.name === 'memory' && !PROD ? ' - demo data resets on restart' : ''})`);
});
