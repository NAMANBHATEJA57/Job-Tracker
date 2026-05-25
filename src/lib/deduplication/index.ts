export class DeduplicationEngine {
  /**
   * Normalizes strings to create a deterministic hash.
   * e.g., "Google, Inc." + "Sr. Software Engineer" -> "google-seniorsoftwareengineer"
   */
  static generateHash(company: string, title: string): string {
    const cleanCompany = this.normalizeCompany(company);
    const cleanTitle = this.normalizeTitle(title);
    
    return Buffer.from(`${cleanCompany}-${cleanTitle}`).toString('base64');
  }

  private static normalizeCompany(company: string): string {
    return company
      .toLowerCase()
      .replace(/,?\s*(inc|llc|ltd|corp)\.?/gi, '')
      .replace(/[^a-z0-9]/g, '')
      .trim();
  }

  private static normalizeTitle(title: string): string {
    let clean = title.toLowerCase();
    
    // Normalize seniorities
    clean = clean.replace(/\b(sr\.?|senior)\b/g, 'senior');
    clean = clean.replace(/\b(jr\.?|junior)\b/g, 'junior');
    
    // Remove fluff
    clean = clean.replace(/\(?(remote|hybrid|onsite)\)?/gi, '');
    clean = clean.replace(/\[?(hiring now)\]?/gi, '');
    
    return clean.replace(/[^a-z0-9]/g, '').trim();
  }
}
