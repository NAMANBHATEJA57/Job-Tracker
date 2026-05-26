// -----------------------------------------------------------------------
// Resume Parser – heuristic structured data extraction (no AI/scoring)
// -----------------------------------------------------------------------

export interface BasicInfo {
  name: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  location: string | null;
}

export interface RoleData {
  currentRole: string | null;
  previousRoles: string[];
  roleTitles: string[];
  seniority: string | null;
  industries: string[];
}

export interface SkillsData {
  designTools: string[];
  uxSkills: string[];
  researchSkills: string[];
  productSkills: string[];
  technicalSkills: string[];
  aiProductKeywords: string[];
  tools: string[];
}

export interface ExperienceData {
  yearsOfExperience: number;
  companiesWorkedAt: string[];
  industries: string[];
  projectTypes: string[];
}

export interface EducationEntry {
  degree: string | null;
  university: string | null;
  specialization: string | null;
  graduationYear: string | null;
}

export interface ExtractedResumeData {
  basicInfo: BasicInfo;
  roles: RoleData;
  skills: SkillsData;
  experience: ExperienceData;
  education: EducationEntry[];
  keywords: string[];
}

// -----------------------------------------------------------------------
// Skill / keyword dictionaries
// -----------------------------------------------------------------------

const DESIGN_TOOLS = [
  'Figma', 'Sketch', 'Adobe XD', 'InVision', 'Zeplin', 'Framer', 'ProtoPie',
  'Adobe Illustrator', 'Adobe Photoshop', 'Principle', 'Marvel', 'Balsamiq',
  'Miro', 'FigJam', 'Axure',
];

const UX_SKILLS = [
  'Wireframing', 'Prototyping', 'Interaction Design', 'Visual Design',
  'Design Systems', 'User Interface', 'UI Design', 'UX Design', 'Information Architecture',
  'Accessibility', 'WCAG', 'Motion Design', 'Micro-interactions', 'Responsive Design',
  'Mobile Design', 'Web Design', 'Design Thinking',
];

const RESEARCH_SKILLS = [
  'UX Research', 'User Research', 'Usability Testing', 'User Interviews', 'A/B Testing',
  'Heuristic Evaluation', 'Card Sorting', 'User Testing', 'Surveys',
  'Ethnographic Research', 'Competitive Analysis', 'Journey Mapping', 'User Journey',
  'Personas', 'Affinity Mapping',
];

const PRODUCT_SKILLS = [
  'Product Thinking', 'Product Strategy', 'Roadmapping', 'Sprint Planning',
  'Agile', 'Scrum', 'Kanban', 'OKR', 'Stakeholder Management',
  'Cross-functional', 'Product Management', 'Go-to-market', 'PRD',
  'User Stories', 'Product Discovery',
];

const TECHNICAL_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Vue', 'Angular', 'Node.js', 'Python',
  'SQL', 'HTML', 'CSS', 'Swift', 'Kotlin', 'Flutter', 'React Native',
  'REST API', 'GraphQL', 'Docker', 'AWS', 'Git', 'GitHub', 'Next.js',
];

const AI_PRODUCT_KEYWORDS = [
  'AI UX', 'AI Product', 'LLM', 'Generative AI', 'ChatGPT', 'GPT',
  'Machine Learning', 'ML', 'AI/ML', 'NLP', 'Computer Vision',
  'Conversational UI', 'AI-first', 'SaaS', 'B2B SaaS', 'B2C',
];

const COMMON_TOOLS = [
  'Jira', 'Confluence', 'Notion', 'Slack', 'Linear', 'Asana', 'Trello',
  'G Suite', 'Microsoft Office', 'Airtable', 'ClickUp', 'Loom',
];

const ROLE_TITLES = [
  'Product Designer', 'UX Designer', 'UI Designer', 'UI/UX Designer',
  'Interaction Designer', 'Visual Designer', 'Senior Product Designer',
  'Lead Product Designer', 'Principal Designer', 'Design Lead',
  'Head of Design', 'VP of Design', 'Director of Design',
  'Founding Designer', 'Product Design Intern', 'Junior Designer',
  'UX Researcher', 'Product Manager', 'Software Engineer',
  'Frontend Developer', 'Frontend Engineer', 'Full Stack Developer',
  'Backend Developer', 'Backend Engineer',
];

const SENIORITY_KEYWORDS: Record<string, string> = {
  'intern': 'Intern',
  'junior': 'Junior',
  'mid-level': 'Mid-level',
  'mid level': 'Mid-level',
  'senior': 'Senior',
  'lead': 'Lead',
  'principal': 'Principal',
  'staff': 'Staff',
  'head': 'Head',
  'director': 'Director',
  'vp': 'VP',
  'founding': 'Founding',
};

const INDUSTRIES = [
  'Fintech', 'Healthtech', 'EdTech', 'E-commerce', 'SaaS', 'B2B', 'B2C',
  'Web3', 'Crypto', 'Gaming', 'Media', 'Retail', 'Travel', 'Logistics',
  'PropTech', 'LegalTech', 'InsurTech', 'Government', 'NGO',
  'Healthcare', 'Finance', 'Banking', 'Consulting',
];

const DEGREE_KEYWORDS = [
  "B.Des", "B.Tech", "B.E.", "B.Sc", "M.Des", "M.Tech", "M.Sc",
  "MBA", "BFA", "MFA", "Bachelor", "Master", "PhD", "Diploma",
  "Associate", "Graduate",
];

// -----------------------------------------------------------------------
// Extraction helpers
// -----------------------------------------------------------------------

function extractEmail(text: string): string | null {
  const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return m ? m[0] : null;
}

function extractPhone(text: string): string | null {
  const m = text.match(/(?:\+?\d{1,3}[\s\-.]?)?\(?\d{2,4}\)?[\s\-.]?\d{3,4}[\s\-.]?\d{4}/);
  return m ? m[0].trim() : null;
}

function extractLinkedIn(text: string): string | null {
  const m = text.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i);
  return m ? `https://${m[0]}` : null;
}

function extractPortfolio(text: string): string | null {
  const m = text.match(/(?:portfolio|behance|dribbble|notion\.so|notion\.site|www\.|https?:\/\/)([^\s]+)/i);
  if (!m) return null;
  const url = m[0].startsWith('http') ? m[0] : `https://${m[0]}`;
  // Skip linkedin, gmail etc.
  if (url.includes('linkedin') || url.includes('gmail') || url.includes('email')) return null;
  return url;
}

function extractName(text: string): string | null {
  // Names typically appear in the first 3 lines, all caps or title case
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    // Skip lines that look like emails, phones, URLs
    if (line.includes('@') || line.match(/^\+?\d/) || line.includes('http')) continue;
    // Title case name: 2-4 words, each starting with capital
    if (line.match(/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/) && line.length < 60) {
      return line;
    }
    // All-caps name
    if (line.match(/^[A-Z\s]{4,40}$/) && line.split(' ').length <= 4) {
      return line.trim();
    }
  }
  return null;
}

function extractLocation(text: string): string | null {
  const locationPatterns = [
    /(?:Location|Based in|Based|Residing in)[:\s]+([^\n,]+)/i,
    /([A-Z][a-z]+(?:,\s*[A-Z][a-z]+)*)\s*[||\|]\s*(?:India|Singapore|Dubai|USA|UK|Canada|Australia|Germany)/i,
  ];
  for (const pattern of locationPatterns) {
    const m = text.match(pattern);
    if (m) return m[1].trim();
  }
  // Detect common city names in first 10 lines
  const cities = ['Bangalore', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Chennai', 'Singapore', 'Dubai', 'London', 'New York', 'San Francisco', 'Noida', 'Gurugram', 'Gurgaon'];
  const firstLines = text.split('\n').slice(0, 10).join(' ');
  for (const city of cities) {
    if (firstLines.includes(city)) return city;
  }
  return null;
}

function extractYearsOfExperience(text: string): number {
  // Prefer direct mention of years
  const matches = [...text.matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:of\s+)?experience/gi)];
  if (matches.length > 0) {
    const nums = matches.map(m => parseFloat(m[1]));
    return Math.max(...nums);
  }
  // Fallback: count work experience entries by year ranges
  const yearRangeMatches = text.matchAll(/(\d{4})\s*[-–—]\s*(\d{4}|Present|present|Current|current)/g);
  let totalYears = 0;
  const now = new Date().getFullYear();
  for (const m of yearRangeMatches) {
    const start = parseInt(m[1]);
    const end = m[2].toLowerCase().includes('present') || m[2].toLowerCase().includes('current')
      ? now : parseInt(m[2]);
    if (start > 2000 && start <= now && end >= start) {
      totalYears += end - start;
    }
  }
  return totalYears > 0 ? Math.min(totalYears, 40) : 0;
}

function extractCompanies(text: string): string[] {
  // Look for company patterns near work experience sections
  const companies: string[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    // Line that looks like "Company Name | Job Title" or "Company Name, Location (YYYY – YYYY)"
    if (line.match(/\|\s*[A-Z]/) || (line.match(/^[A-Z][A-Za-z\s&.]+(?:,|\s{2,}|\|)\s*[A-Z]/) && line.length < 100)) {
      const companyPart = line.split(/\||,/)[0].trim();
      if (companyPart && companyPart.length > 2 && companyPart.length < 60) {
        companies.push(companyPart);
      }
    }
  }
  return [...new Set(companies)].slice(0, 10);
}

function matchList(text: string, list: string[]): string[] {
  const lower = text.toLowerCase();
  return list.filter(item => lower.includes(item.toLowerCase()));
}

function extractSeniority(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [keyword, label] of Object.entries(SENIORITY_KEYWORDS)) {
    if (lower.includes(keyword)) return label;
  }
  return null;
}

function extractRoleTitles(text: string): string[] {
  return matchList(text, ROLE_TITLES);
}

function extractEducation(text: string): EducationEntry[] {
  const entries: EducationEntry[] = [];
  const lines = text.split('\n').map(l => l.trim());

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const hasDegree = DEGREE_KEYWORDS.some(d => line.includes(d));
    if (!hasDegree) continue;

    const degree = DEGREE_KEYWORDS.find(d => line.includes(d)) || null;
    const yearMatch = line.match(/\b(19|20)\d{2}\b/);
    const graduation = yearMatch ? yearMatch[0] : null;

    // University is often on next line or same line
    let university: string | null = null;
    let specialization: string | null = null;
    if (line.includes(',') || line.includes('|')) {
      const parts = line.split(/,|\|/).map(p => p.trim());
      university = parts.find(p => p.match(/University|Institute|College|School|Academy|IIT|NIT|MIT/i)) || null;
      specialization = parts.find(p => !DEGREE_KEYWORDS.some(d => p.includes(d)) && p !== university && p.length > 3) || null;
    } else {
      university = lines[i + 1]?.match(/University|Institute|College|School|Academy/i) ? lines[i + 1].trim() : null;
    }

    entries.push({ degree, university, specialization, graduationYear: graduation });
  }

  return entries.slice(0, 5);
}

// -----------------------------------------------------------------------
// Main exported parser function
// -----------------------------------------------------------------------

export async function parseResumeHeuristically(resumeText: string): Promise<ExtractedResumeData> {
  const text = resumeText;

  const basicInfo: BasicInfo = {
    name: extractName(text),
    email: extractEmail(text),
    phone: extractPhone(text),
    linkedinUrl: extractLinkedIn(text),
    portfolioUrl: extractPortfolio(text),
    location: extractLocation(text),
  };

  const roleTitles = extractRoleTitles(text);
  const roles: RoleData = {
    currentRole: roleTitles[0] || null,
    previousRoles: roleTitles.slice(1),
    roleTitles,
    seniority: extractSeniority(text),
    industries: matchList(text, INDUSTRIES),
  };

  const skills: SkillsData = {
    designTools: matchList(text, DESIGN_TOOLS),
    uxSkills: matchList(text, UX_SKILLS),
    researchSkills: matchList(text, RESEARCH_SKILLS),
    productSkills: matchList(text, PRODUCT_SKILLS),
    technicalSkills: matchList(text, TECHNICAL_SKILLS),
    aiProductKeywords: matchList(text, AI_PRODUCT_KEYWORDS),
    tools: matchList(text, COMMON_TOOLS),
  };

  const experience: ExperienceData = {
    yearsOfExperience: extractYearsOfExperience(text),
    companiesWorkedAt: extractCompanies(text),
    industries: matchList(text, INDUSTRIES),
    projectTypes: [], // could be extended
  };

  const education = extractEducation(text);

  const allSkills = [
    ...skills.designTools, ...skills.uxSkills, ...skills.researchSkills,
    ...skills.productSkills, ...skills.technicalSkills, ...skills.aiProductKeywords,
    ...skills.tools,
  ];
  const keywords = [...new Set(allSkills)];

  return { basicInfo, roles, skills, experience, education, keywords };
}
