import fs from 'node:fs';
import pg from 'pg';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
});

await client.connect();
await client.query(schema);
await client.end();
console.log('Migrate xong.');
