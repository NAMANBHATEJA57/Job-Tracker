import { RawScrapedJob } from "@/scraper/types";

export interface FilterResult {
  matches: boolean;
  reason?: string;
  parsedMetadata?: {
    detectedExperience?: { min?: number; max?: number };
    detectedSalary?: number;
    detectedAts?: string;
    isRemote?: boolean;
    isHybrid?: boolean;
    isSponsorshipAvailable?: boolean;
    isRecruiterAgency?: boolean;
  };
}

export class FilterService {
  /**
   * Evaluates a scraped job against a scraping profile's criteria.
   */
  public static evaluate(
    profile: any,
    job: RawScrapedJob,
    description: string
  ): FilterResult {
    const textToSearch = `${job.title}\n${description}`.toLowerCase();
    const metadata: NonNullable<FilterResult["parsedMetadata"]> = {};

    // 1. Company Blacklist Filter
    if (profile.companyBlacklist && profile.companyBlacklist.length > 0) {
      const companyLower = job.companyName.toLowerCase();
      const isBlacklisted = profile.companyBlacklist.some((blacklisted: string) => {
        const item = blacklisted.toLowerCase().trim();
        return item && (companyLower === item || companyLower.includes(item));
      });
      if (isBlacklisted) {
        return {
          matches: false,
          reason: `Company "${job.companyName}" is in the blacklist.`,
        };
      }
    }

    // 2. Excluded Keywords Filter
    if (profile.excludedKeywords && profile.excludedKeywords.length > 0) {
      for (const keyword of profile.excludedKeywords) {
        const kwLower = keyword.toLowerCase().trim();
        if (kwLower && textToSearch.includes(kwLower)) {
          return {
            matches: false,
            reason: `Excluded keyword "${keyword}" found in title or description.`,
          };
        }
      }
    }

    // 3. Job Title Filters (Target Titles & Seniority)
    if (profile.jobTitles && profile.jobTitles.length > 0) {
      const titleLower = job.title.toLowerCase();
      const matchesTitle = profile.jobTitles.some((target: string) => {
        const tgt = target.toLowerCase().trim();
        return tgt && titleLower.includes(tgt);
      });
      if (!matchesTitle) {
        return {
          matches: false,
          reason: `Job title "${job.title}" does not match any targeted job titles.`,
        };
      }
    }

    // 4. Remote Preference Filter
    const titleAndDesc = `${job.title} ${job.location} ${description}`.toLowerCase();
    const isRemote =
      job.isRemote ||
      titleAndDesc.includes("remote") ||
      titleAndDesc.includes("work from home") ||
      titleAndDesc.includes("wfh");
    const isHybrid = titleAndDesc.includes("hybrid") || titleAndDesc.includes("flexible work");
    
    metadata.isRemote = isRemote;
    metadata.isHybrid = isHybrid;

    if (profile.remotePreference && profile.remotePreference !== "ANY") {
      const pref = profile.remotePreference;
      if (pref === "REMOTE_ONLY" && !isRemote) {
        return {
          matches: false,
          reason: `Remote preference is REMOTE_ONLY, but job is not remote.`,
        };
      }
      if (pref === "HYBRID" && !isHybrid) {
        return {
          matches: false,
          reason: `Remote preference is HYBRID, but job is not hybrid.`,
        };
      }
      if (pref === "ONSITE" && (isRemote || isHybrid)) {
        return {
          matches: false,
          reason: `Remote preference is ONSITE, but job is remote/hybrid.`,
        };
      }
    }

    // 5. Country / Region Filter
    if (profile.countries && profile.countries.length > 0) {
      const locLower = job.location.toLowerCase();
      const matchesCountry = profile.countries.some((c: string) => {
        const country = c.toLowerCase().trim();
        return country && (locLower.includes(country) || (country === "remote" && isRemote));
      });
      if (!matchesCountry) {
        return {
          matches: false,
          reason: `Location "${job.location}" does not match targeted countries/regions.`,
        };
      }
    }

    // 6. ATS Platform detection
    const urlToCheck = `${job.originalUrl} ${description}`.toLowerCase();
    let detectedAts = "";
    if (urlToCheck.includes("greenhouse.io")) detectedAts = "Greenhouse";
    else if (urlToCheck.includes("lever.co")) detectedAts = "Lever";
    else if (urlToCheck.includes("workable.com")) detectedAts = "Workable";
    else if (urlToCheck.includes("ashbyhq.com")) detectedAts = "Ashby";
    else if (urlToCheck.includes("bamboohr.com")) detectedAts = "BambooHR";
    
    if (detectedAts) {
      metadata.detectedAts = detectedAts;
    }

    if (profile.atsPlatforms && profile.atsPlatforms.length > 0) {
      if (!detectedAts) {
        return {
          matches: false,
          reason: `Profile requires specific ATS platforms, but none were detected.`,
        };
      }
      const matchesAts = profile.atsPlatforms.some((platform: string) =>
        platform.toLowerCase().trim() === detectedAts.toLowerCase()
      );
      if (!matchesAts) {
        return {
          matches: false,
          reason: `Detected ATS "${detectedAts}" is not in the required list.`,
        };
      }
    }

    // 7. Recruiter Preference
    const isRecruiterAgency =
      textToSearch.includes("staffing agency") ||
      textToSearch.includes("recruitment agency") ||
      textToSearch.includes("on behalf of our client") ||
      textToSearch.includes("recruiting firm") ||
      textToSearch.includes("consulting client");
    
    metadata.isRecruiterAgency = isRecruiterAgency;

    if (profile.recruiterPreference === "DIRECT_ONLY" && isRecruiterAgency) {
      return {
        matches: false,
        reason: `Recruiter preference is DIRECT_ONLY, but recruiter agency patterns were detected.`,
      };
    }

    // 8. Visa Sponsorship Analysis
    const hasSponsorshipNotAvailable =
      textToSearch.includes("sponsorship is not available") ||
      textToSearch.includes("not able to sponsor") ||
      textToSearch.includes("unable to sponsor") ||
      textToSearch.includes("no visa sponsorship") ||
      textToSearch.includes("does not offer sponsorship") ||
      textToSearch.includes("cannot sponsor") ||
      textToSearch.includes("must be authorized to work");

    const hasSponsorshipAvailable =
      textToSearch.includes("sponsorship available") ||
      textToSearch.includes("visa sponsorship") ||
      textToSearch.includes("we sponsor") ||
      textToSearch.includes("will sponsor") ||
      textToSearch.includes("h1b sponsorship") ||
      textToSearch.includes("sponsorship is offered");

    const isSponsorshipAvailable = hasSponsorshipAvailable && !hasSponsorshipNotAvailable;
    metadata.isSponsorshipAvailable = isSponsorshipAvailable;

    if (profile.visaPreference === "REQUIRED" && hasSponsorshipNotAvailable) {
      return {
        matches: false,
        reason: `Visa sponsorship is required, but description explicitly excludes it.`,
      };
    }
    if (profile.visaPreference === "REQUIRED" && !hasSponsorshipAvailable && textToSearch.includes("sponsorship")) {
      return {
        matches: false,
        reason: `Visa sponsorship is required, but none was detected in text containing sponsorship mentions.`,
      };
    }

    // 9. Years of Experience Heuristics
    const exp = this.parseExperience(description);
    metadata.detectedExperience = exp;

    if (exp.min !== undefined) {
      if (profile.experienceMax !== null && profile.experienceMax !== undefined) {
        if (exp.min > profile.experienceMax) {
          return {
            matches: false,
            reason: `Detected minimum experience of ${exp.min} years exceeds profile maximum of ${profile.experienceMax} years.`,
          };
        }
      }
    }
    if (exp.max !== undefined) {
      if (profile.experienceMin !== null && profile.experienceMin !== undefined) {
        if (exp.max < profile.experienceMin) {
          return {
            matches: false,
            reason: `Detected maximum experience of ${exp.max} years is below profile minimum of ${profile.experienceMin} years.`,
          };
        }
      }
    }

    // 10. Skills Filter (At least one must match if provided)
    if (profile.skills && profile.skills.length > 0) {
      const matchedSkills = profile.skills.filter((skill: string) => {
        const skLower = skill.toLowerCase().trim();
        return skLower && textToSearch.includes(skLower);
      });
      if (matchedSkills.length === 0) {
        return {
          matches: false,
          reason: `None of the required skills (${profile.skills.join(", ")}) were found in description.`,
        };
      }
    }

    // 11. Salary Range Filter
    const salary = this.parseSalary(description);
    if (salary) {
      metadata.detectedSalary = salary;
      if (profile.salaryMin && salary < profile.salaryMin) {
        return {
          matches: false,
          reason: `Detected salary of ${salary} is below profile minimum of ${profile.salaryMin}.`,
        };
      }
    }

    // 12. Employment Type Filter
    if (profile.employmentTypes && profile.employmentTypes.length > 0) {
      let matchedType = false;
      const descLower = description.toLowerCase();
      
      const isContract = descLower.includes("contract") || descLower.includes("contractor") || descLower.includes("temporary");
      const isIntern = descLower.includes("intern") || descLower.includes("internship");
      const isPartTime = descLower.includes("part-time") || descLower.includes("part time");
      const isFreelance = descLower.includes("freelance") || descLower.includes("freelancer");
      const isFullTime = !isContract && !isIntern && !isPartTime && !isFreelance;

      for (const type of profile.employmentTypes) {
        if (type === "CONTRACT" && isContract) matchedType = true;
        else if (type === "INTERNSHIP" && isIntern) matchedType = true;
        else if (type === "PART_TIME" && isPartTime) matchedType = true;
        else if (type === "FREELANCE" && isFreelance) matchedType = true;
        else if (type === "FULL_TIME" && isFullTime) matchedType = true;
      }

      if (!matchedType) {
        return {
          matches: false,
          reason: `Job employment type does not match requested types.`,
        };
      }
    }

    return {
      matches: true,
      parsedMetadata: metadata,
    };
  }

  /**
   * Helper to parse years of experience from description text.
   */
  private static parseExperience(text: string): { min?: number; max?: number } {
    // Look for patterns like "3-5 years", "3 to 5 years", "5+ years", "at least 3 years"
    const rangeRegex = /(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)/i;
    const plusRegex = /(\d+)\s*\+\s*(?:years?|yrs?)/i;
    const minRegex = /(?:minimum|at least|required)\s*(\d+)\s*(?:years?|yrs?)/i;

    const rangeMatch = text.match(rangeRegex);
    if (rangeMatch) {
      return { min: parseInt(rangeMatch[1], 10), max: parseInt(rangeMatch[2], 10) };
    }

    const plusMatch = text.match(plusRegex);
    if (plusMatch) {
      return { min: parseInt(plusMatch[1], 10) };
    }

    const minMatch = text.match(minRegex);
    if (minMatch) {
      return { min: parseInt(minMatch[1], 10) };
    }

    return {};
  }

  /**
   * Helper to parse salary numbers from description.
   */
  private static parseSalary(text: string): number | null {
    // Look for "$100,000", "$120k", "150,000 USD"
    const salRegex = /\$\s*(\d{1,3}(?:,\d{3})+|\d+k|\d+)\b/i;
    const match = text.match(salRegex);
    if (match) {
      let valStr = match[1].toLowerCase().replace(/,/g, "");
      if (valStr.endsWith("k")) {
        return parseFloat(valStr) * 1000;
      }
      return parseFloat(valStr);
    }
    return null;
  }
}
