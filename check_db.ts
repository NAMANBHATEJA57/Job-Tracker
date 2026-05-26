import { db } from './src/lib/db';

async function main() {
  const scrapeRes = await db.execute(`
    SELECT column_name FROM information_schema.columns 
    WHERE table_name = 'scrape_sessions' ORDER BY ordinal_position
  `);
  console.log('scrape_sessions columns:', JSON.stringify(scrapeRes));

  const tablesRes = await db.execute(`
    SELECT table_name FROM information_schema.tables 
    WHERE table_schema = 'public' ORDER BY table_name
  `);
  console.log('All tables:', JSON.stringify(tablesRes));
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
