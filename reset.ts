import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function reset() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing in .env.local");
    process.exit(1);
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    console.log("Dropping public schema...");
    await sql`DROP SCHEMA public CASCADE;`;
    console.log("Recreating public schema...");
    await sql`CREATE SCHEMA public;`;
    console.log("Database reset successfully.");
  } catch (error) {
    console.error("Error resetting database:", error);
    process.exit(1);
  }
}

reset();
