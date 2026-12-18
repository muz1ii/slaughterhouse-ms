const db = require('../db');

const TYPE_ITEM = { Cow: 'Beef', Buffalo: 'Buffalo Meat', Goat: 'Goat Meat', Sheep: 'Mutton' };
const CATEGORIES = ['Employee salaries', 'Labor charges', 'Electricity', 'Water', 'Transportation',
  'Equipment maintenance', 'Packaging', 'Rent', 'Other expenses'];
const BY_PRODUCTS = ['Bones', 'Fat'];

// A-001, S-001, C-001 ... (one shared counter, atomic in the database)
const nextId = async prefix => `${prefix}-${String(await db.seq('seq')).padStart(3, '0')}`;
const nextInvoice = async () => `INV-${await db.seq('inv')}`;

module.exports = { nextId, nextInvoice, TYPE_ITEM, CATEGORIES, BY_PRODUCTS };
