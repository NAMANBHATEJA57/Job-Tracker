export interface ExtractedResumeProfile {
  skills: string[];
  tools: string[];
  yearsOfExperience: number;
  industries: string[];
  roleTitles: string[];
  keywords: string[];
  education: Array<{ degree: string; institution: string; year: string }>;
  strengths: string;
  sponsorshipSuitability: string;
}

const COMMON_SKILLS = [
  "JavaScript", "TypeScript", "React", "Node.js", "Python", "SQL", "Next.js", "System Design",
  "Tailwind", "CSS", "HTML", "AWS", "Docker", "Kubernetes", "GraphQL", "REST",
  "UI", "UX", "Product Design", "Figma", "Wireframing", "Prototyping", "User Research"
];

const COMMON_TOOLS = ["Git", "GitHub", "Jira", "VS Code", "Figma", "Sketch", "Notion"];
const COMMON_ROLES = ["Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "Product Designer", "UX Designer", "UI Designer", "Product Manager"];
const COMMON_INDUSTRIES = ["Fintech", "Healthtech", "E-commerce", "SaaS", "B2B", "B2C", "Web3"];

export async function parseResumeWithAI(resumeText: string): Promise<ExtractedResumeProfile> {
  const text = resumeText.toLowerCase();

  // Basic extraction logic (No AI)
  const extractedSkills = COMMON_SKILLS.filter(skill => text.includes(skill.toLowerCase()));
  const extractedTools = COMMON_TOOLS.filter(tool => text.includes(tool.toLowerCase()));
  const extractedRoles = COMMON_ROLES.filter(role => text.includes(role.toLowerCase()));
  const extractedIndustries = COMMON_INDUSTRIES.filter(ind => text.includes(ind.toLowerCase()));

  // Try to find years of experience (e.g., "5 years", "3+ years")
  let yearsOfExperience = 0;
  const expMatch = text.match(/(\d+)\+?\s*(?:years|yrs)/);
  if (expMatch && expMatch[1]) {
    yearsOfExperience = parseInt(expMatch[1], 10);
  }

  return {
    skills: extractedSkills.length > 0 ? extractedSkills : ["General Software"],
    tools: extractedTools,
    yearsOfExperience: yearsOfExperience || 1, // default to 1
    industries: extractedIndustries,
    roleTitles: extractedRoles.length > 0 ? extractedRoles : ["Software Professional"],
    keywords: [...extractedSkills, ...extractedTools],
    education: [],
    strengths: "Parsed heuristically from resume.",
    sponsorshipSuitability: "Unknown"
  };
}
