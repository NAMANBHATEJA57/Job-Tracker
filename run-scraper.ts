import { ScraperManager } from './src/scraper/engine';

async function main() {
  const scraper = ScraperManager.getInstance();
  await scraper.init();
  
  // Based on the CV, Naman is a Senior Product Designer with AI experience
  const searchUrl = 'https://www.linkedin.com/jobs/search/?keywords=Product%20Designer&location=India&f_TPR=r604800'; // Past week
  
  console.log('Starting scraper for Product Designer roles...');
  scraper.enqueueJobSearch(searchUrl, 'linkedin');
  
  // A hacky wait to let the queue process
  console.log('Waiting for scraper to complete...');
  await new Promise(resolve => setTimeout(resolve, 60000));
  console.log('Done waiting. Exiting.');
  process.exit(0);
}

main().catch(console.error);
