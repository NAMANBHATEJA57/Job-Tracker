import { listingsQueue } from './queue/queues';

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === 'scrape') {
    const keywords = ['Product Designer', 'UX Designer'];
    const location = 'Singapore';
    
    console.log(`Enqueueing scrape job for ${keywords.join(', ')} in ${location}...`);
    
    await listingsQueue.add('linkedin-search', {
      platform: 'linkedin',
      keywords,
      location,
    });
    
    console.log('Job enqueued. Start the worker to process it.');
  } else {
    console.log('Available commands: scrape');
  }
  
  process.exit(0);
}

main().catch(console.error);
