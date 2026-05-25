export type ATSPlatform = 
  | 'Greenhouse'
  | 'Lever'
  | 'Workable'
  | 'Ashby'
  | 'BambooHR'
  | 'SmartRecruiters'
  | 'Teamtailor'
  | 'Recruitee'
  | 'JazzHR'
  | 'Rippling'
  | 'Comeet'
  | 'Unknown';

const ATS_PATTERNS: Record<Exclude<ATSPlatform, 'Unknown'>, RegExp[]> = {
  Greenhouse: [/boards\.greenhouse\.io/, /greenhouse\.io\/careers/],
  Lever: [/jobs\.lever\.co/],
  Workable: [/apply\.workable\.com/, /.*\.workable\.com\/j\//],
  Ashby: [/jobs\.ashbyhq\.com/],
  BambooHR: [/.*\.bamboohr\.com\/careers/],
  SmartRecruiters: [/careers\.smartrecruiters\.com/, /smartrecruiters\.com\/.*\/company/],
  Teamtailor: [/careers\.teamtailor\.com/, /jobs\.teamtailor\.com/],
  Recruitee: [/.*\.recruitee\.com/],
  JazzHR: [/.*\.applytojob\.com/],
  Rippling: [/.*\.rippling-ats\.com/],
  Comeet: [/.*\.comeet\.com/]
};

/**
 * Analyzes an Apply URL and determines the underlying ATS platform.
 */
export function detectATSPlatform(applyUrl: string): ATSPlatform {
  if (!applyUrl) return 'Unknown';
  
  for (const [platform, patterns] of Object.entries(ATS_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(applyUrl)) {
        return platform as ATSPlatform;
      }
    }
  }
  
  return 'Unknown';
}
