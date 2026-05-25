"use client";

import { useEffect, useState } from "react";
import { Sparklines, SparklinesLine } from 'react-sparklines';
import { UploadCloud, Play, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const [data, setData] = useState({
    metrics: { totalApplied: 0, activeProcesses: 0, interviewRate: "0%" },
    insight: "Loading insights..."
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [driveLink, setDriveLink] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  const [isScraping, setIsScraping] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [scrapeStatus, setScrapeStatus] = useState<any>(null);

  const [targetCountries, setTargetCountries] = useState("India");
  const [targetRoles, setTargetRoles] = useState("Frontend Engineer, Full Stack Developer");

  useEffect(() => {
    fetch('/api/analytics')
      .then(res => res.json())
      .then(json => {
        if (json.metrics) setData(json);
      })
      .catch(console.error);
  }, []);

  // Polling for scrape status
  useEffect(() => {
    if (!sessionId || !isScraping) return;
    const interval = setInterval(() => {
      fetch(`/api/scraper/status?sessionId=${sessionId}`)
        .then(res => res.json())
        .then(json => {
          if (json.session) {
            setScrapeStatus(json.session);
            if (json.session.status === 'COMPLETED' || json.session.status === 'FAILED') {
              setIsScraping(false);
            }
          }
        });
    }, 3000);
    return () => clearInterval(interval);
  }, [sessionId, isScraping]);

  const handleParseResume = async () => {
    if (!resumeFile && !driveLink) return alert("Please upload a file or provide a drive link.");
    
    setIsParsing(true);
    try {
      const formData = new FormData();
      if (resumeFile) formData.append("file", resumeFile);
      if (driveLink) formData.append("driveLink", driveLink);
      formData.append("name", resumeFile?.name || "Drive Resume");

      const res = await fetch("/api/resumes/parse", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (json.success) {
        setProfile(json.profile);
      } else {
        alert("Error parsing resume: " + json.error);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to parse resume.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleStartScraping = async () => {
    if (!profile) return alert("Please parse a resume first to create a job profile.");
    setIsScraping(true);
    setScrapeStatus(null);
    try {
      const res = await fetch("/api/scraper/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeProfileId: profile.id,
          targetCountries: targetCountries.split(',').map(s => s.trim()),
          targetRoles: targetRoles.split(',').map(s => s.trim()),
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSessionId(json.sessionId);
      } else {
        alert("Error starting scraper: " + json.error);
        setIsScraping(false);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to start scraper.");
      setIsScraping(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 bg-background">
      <h1 className="text-3xl font-bold mb-8">Command Center</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Left Column: Resume Input & Profile */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
            <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-primary" />
              1. Resume Intelligence
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-muted/50 transition-colors">
                <input 
                  type="file" 
                  accept=".pdf" 
                  className="hidden" 
                  id="resume-upload" 
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                />
                <label htmlFor="resume-upload" className="cursor-pointer w-full h-full flex flex-col items-center">
                  <UploadCloud className="w-8 h-8 text-muted-foreground mb-2" />
                  <span className="text-sm font-medium">
                    {resumeFile ? resumeFile.name : "Upload PDF Resume"}
                  </span>
                </label>
              </div>
              <div className="flex flex-col justify-center">
                <div className="text-sm font-medium mb-2 text-center">OR</div>
                <input 
                  type="url" 
                  placeholder="Google Drive Link..." 
                  className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={driveLink}
                  onChange={(e) => setDriveLink(e.target.value)}
                />
              </div>
            </div>
            <button 
              onClick={handleParseResume} 
              disabled={isParsing || (!resumeFile && !driveLink)}
              className="w-full bg-primary text-primary-foreground py-2.5 rounded-md font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isParsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {isParsing ? "Analyzing Resume..." : "Parse & Build Profile"}
            </button>
          </div>

          {profile && (
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm animate-in fade-in slide-in-from-bottom-4">
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
                <CheckCircle className="w-5 h-5 text-green-500" />
                2. Job Profile Configured
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground mb-1">Keywords Extracted</p>
                  <div className="flex flex-wrap gap-1">
                    {profile.keywords?.slice(0, 5).map((kw: string) => (
                      <span key={kw} className="px-2 py-0.5 bg-secondary text-secondary-foreground rounded-full text-xs">{kw}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Top Skills</p>
                  <div className="flex flex-wrap gap-1">
                    {profile.skills?.slice(0, 5).map((kw: string) => (
                      <span key={kw} className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-xs">{kw}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Experience</p>
                  <p className="font-medium">{profile.yearsOfExperience} Years</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Sponsorship Suitability</p>
                  <p className="font-medium">{profile.sponsorshipSuitability || 'Unknown'}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Scraper Controls */}
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-primary/20 bg-primary/5 shadow-sm">
            <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
              <Play className="w-5 h-5 text-primary" />
              3. Start Scraping
            </h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Target Countries</label>
                <input 
                  type="text" 
                  value={targetCountries}
                  onChange={e => setTargetCountries(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" 
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Target Roles</label>
                <input 
                  type="text" 
                  value={targetRoles}
                  onChange={e => setTargetRoles(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" 
                />
              </div>
            </div>
            
            <button 
              onClick={handleStartScraping}
              disabled={!profile || isScraping}
              className="w-full bg-primary text-primary-foreground py-3 rounded-md font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              {isScraping ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
              {isScraping ? "Scraping in Progress..." : "Start Scraping"}
            </button>
            
            {!profile && (
              <p className="text-xs text-center text-muted-foreground mt-3 flex items-center justify-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Parse a resume first to enable scraping.
              </p>
            )}
          </div>

          {(isScraping || scrapeStatus) && (
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm animate-in zoom-in-95">
              <h3 className="font-semibold mb-4 flex items-center justify-between">
                Live Progress
                {scrapeStatus?.status === 'COMPLETED' && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">DONE</span>}
                {scrapeStatus?.status === 'FAILED' && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">FAILED</span>}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Jobs Discovered</span>
                    <span className="font-medium">{scrapeStatus?.jobsDiscovered || 0}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: scrapeStatus?.jobsDiscovered > 0 ? '100%' : '5%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Duplicates Removed</span>
                    <span className="font-medium text-orange-500">{scrapeStatus?.duplicatesRemoved || 0}</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground flex items-center gap-1">
                      Resume Match Analysis
                      {isScraping && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
                    </span>
                    <span className="font-medium text-primary">{scrapeStatus?.jobsMatched || 0} scored</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ 
                      width: scrapeStatus?.jobsDiscovered ? `${Math.min(100, ((scrapeStatus.jobsMatched || 0) / scrapeStatus.jobsDiscovered) * 100)}%` : '0%' 
                    }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Existing KPI Grid */}
      <h2 className="text-xl font-semibold mb-4">Analytics Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 rounded-lg border border-border bg-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Total Applied</h3>
            <p className="text-3xl font-semibold">{data.metrics.totalApplied}</p>
          </div>
          <div className="mt-4 h-12 w-full opacity-50">
            <Sparklines data={[5, 10, 5, 20, 8, 15]} margin={5}>
              <SparklinesLine color="var(--primary)" style={{ fill: "none" }} />
            </Sparklines>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Active Processes</h3>
            <p className="text-3xl font-semibold">{data.metrics.activeProcesses}</p>
          </div>
          <div className="mt-4 h-12 w-full opacity-50">
            <Sparklines data={[1, 1, 2, 2, 4, 3]} margin={5}>
              <SparklinesLine color="var(--primary)" style={{ fill: "none" }} />
            </Sparklines>
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border bg-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Interview Rate</h3>
            <p className="text-3xl font-semibold">{data.metrics.interviewRate}</p>
          </div>
          <div className="mt-4 h-12 w-full opacity-50">
            <Sparklines data={[2, 4, 3, 5, 9, 8]} margin={5}>
              <SparklinesLine color="var(--primary)" style={{ fill: "none" }} />
            </Sparklines>
          </div>
        </div>
      </div>
    </div>
  );
}

