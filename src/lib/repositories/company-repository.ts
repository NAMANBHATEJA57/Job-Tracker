import { db } from '../db';
import { companies } from '../db/schema';
import { eq, ilike } from 'drizzle-orm';
import type { InferInsertModel } from 'drizzle-orm';

export type InsertCompany = InferInsertModel<typeof companies>;

export class CompanyRepository {
  /**
   * Finds a company by exact or case-insensitive name match
   */
  async findByName(name: string) {
    return await db.query.companies.findFirst({
      where: ilike(companies.name, name)
    });
  }

  /**
   * Inserts a new company
   */
  async createCompany(data: InsertCompany) {
    const [inserted] = await db.insert(companies).values(data).returning();
    return inserted;
  }

  /**
   * Finds or creates a company by name
   */
  async findOrCreate(name: string) {
    const existing = await this.findByName(name);
    if (existing) return existing;
    
    return await this.createCompany({ name });
  }
}
