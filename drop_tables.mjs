import { getDb } from './api/queries/connection.js';
const db = getDb();
await db.execute('DROP TABLE IF EXISTS broker_data');
await db.execute('DROP TABLE IF EXISTS ticker_entries');
await db.execute('DROP TABLE IF EXISTS settings');
console.log('Tables dropped');
