import { ScraperManager } from './src/scraper/engine';

async function main() {
  const scraper = ScraperManager.getInstance();
  await scraper.init();
  
  // Test multiple adapters
  const tests = [
    { url: 'https://remoteok.com/api', platform: 'remoteok', label: 'RemoteOK (public JSON API)' },
    { url: 'https://berlinstartupjobs.com/feed/?s=designer', platform: 'berlinstartupjobs', label: 'Berlin Startup Jobs (RSS)' },
    { url: 'https://api.mycareersfuture.gov.sg/v2/jobs?limit=10&search=designer', platform: 'mycareersfuture', label: 'MyCareersFuture (SG Gov API)' },
  ];

  for (const t of tests) {
    console.log(`\n▶ Starting ${t.label}...`);
    scraper.enqueueJobSearch(t.url, t.platform);
  }

  console.log('\nWaiting for all scrapers to complete (45s)...');
  await new Promise(resolve => setTimeout(resolve, 45000));
  console.log('Done. Exiting.');
  process.exit(0);
}

main().catch(console.error);
