require('dotenv/config');
const { createConnection } = require('mysql2/promise');

async function drop() {
  const url = new URL(process.env.DATABASE_URL);
  const conn = await createConnection({
    host: url.hostname,
    port: url.port || 3306,
    user: url.username,
    password: url.password,
    database: url.pathname.slice(1).split('?')[0],
  });
  await conn.execute('DROP TABLE IF EXISTS broker_data');
  await conn.execute('DROP TABLE IF EXISTS ticker_entries');
  await conn.execute('DROP TABLE IF EXISTS settings');
  console.log('Tables dropped');
  await conn.end();
}

drop().catch(console.error);
