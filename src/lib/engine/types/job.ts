export interface CanonicalJob {
  canonicalTitle: string;
  companyName: string;
  normalizedLocation: string;
  country: string;
  region: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'OTHER';
  experienceLevel: string;
  
  description: string;
  skills: string[];
  salary?: { min: number; max: number; currency: string; format: string };
  isRemote: boolean;
  isHybrid: boolean;
  visaSponsorship: boolean;
  relocationOffered: boolean;
  
  sources: JobSource[];
  
  status: 'OPEN' | 'EXPIRED' | 'REJECTED';
  postedDate?: Date;
  scrapedDate: Date;
  
  // Stored when synced with Notion
  notionPageId?: string;
}

export interface JobSource {
  platform: string; 
  originalUrl: string;
  applyUrl?: string;
  rawTitle: string;
}
