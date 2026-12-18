const { MONGODB_URI, PROD } = require('../config');

// MONGODB_URI set  -> real MongoDB (Atlas). Not set -> in-memory demo database (development only).
if (!MONGODB_URI && PROD) throw new Error('Set MONGODB_URI');
const driver = MONGODB_URI ? require('./mongo') : require('./memory');

const withId = d => { if (!d) return d; const { _id, ...rest } = d; return { id: String(_id), ...rest }; };

module.exports = driver;
module.exports.withId = withId;
module.exports.list = async (...a) => (await driver.find(...a)).map(withId);
module.exports.get = async (c, id) => withId(await driver.findOne(c, { _id: String(id) }));
