import { db } from './src/lib/db';

async function main() {
  const sessions = await db.execute('SELECT * FROM scrape_sessions ORDER BY created_at DESC LIMIT 5');
  console.log('=== SESSIONS ===');
  console.log(sessions);

  const logs = await db.execute('SELECT * FROM scrape_logs ORDER BY created_at DESC LIMIT 15');
  console.log('=== LOGS ===');
  console.log(logs);

  const results = await db.execute('SELECT * FROM scrape_results ORDER BY created_at DESC LIMIT 5');
  console.log('=== RESULTS ===');
  console.log(results);

  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
