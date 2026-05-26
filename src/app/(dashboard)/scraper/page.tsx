"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Play, Square, RotateCcw, Save, FolderOpen, Trash2, ChevronDown,
  ChevronUp, Circle, CheckCircle2, XCircle, AlertTriangle, Clock,
  Zap, Database, Filter, Layers, Terminal, List, History,
  ExternalLink, Copy, Check, Loader2, Briefcase, Users
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────

type SourceInfo = {
  id: string; platform: string; health: string; status: string;
  lastSuccessfulScrape: string | null; estimatedJobCount: number;
};

type LogEntry = {
  id: string; level: "info" | "warning" | "error"; message: string;
  source: string | null; createdAt: string;
};

type ScrapeResult = {
  id: string; title: string; companyName: string; location: string;
  isRemote: boolean; platform: string; originalUrl: string;
  status: "PENDING" | "APPROVED" | "DISCARDED"; isDuplicate: boolean;
  parsedMetadata: any; createdAt: string;
  applyUrl?: string | null;
  atsUrl?: string | null;
  recruiterUrl?: string | null;
  companyUrl?: string | null;
  careersPageUrl?: string | null;
  postedDate?: string | null;
  sourceJobId?: string | null;
  atsProvider?: string | null;
  recruiterLinks?: any;
};

type Session = {
  id: string; status: string; jobsDiscovered: number;
  duplicatesRemoved: number; failedSources: number; createdAt: string;
};

type Preset = { id: string; name: string; config: any; };

// ─── Prioritized Sourcing Channels Helper ────────────────────────────────────

function getPrioritizedChannels(r: ScrapeResult) {
  const channels: { label: string; url: string; priority: number; type: string }[] = [];
  
  if (r.atsUrl || (r.applyUrl && r.atsProvider)) {
    channels.push({
      label: r.atsProvider ? `ATS (${r.atsProvider})` : "Direct ATS",
      url: r.atsUrl || r.applyUrl || "",
      priority: 1,
      type: "ats"
    });
  }
  
  if (r.careersPageUrl || r.companyUrl) {
    channels.push({
      label: "Careers Page",
      url: r.careersPageUrl || r.companyUrl || "",
      priority: 2,
      type: "careers"
    });
  }
  
  if (r.recruiterUrl) {
    channels.push({
      label: "Recruiter Link",
      url: r.recruiterUrl,
      priority: 3,
      type: "recruiter"
    });
  }
  
  // LinkedIn / Wellfound / Original board
  channels.push({
    label: r.platform || "Source Board",
    url: r.originalUrl,
    priority: 4,
    type: "board"
  });

  return channels.sort((a, b) => a.priority - b.priority);
}

const ALL_SOURCES = [
  { key: "linkedin",        label: "LinkedIn" },
  { key: "wellfound",       label: "Wellfound" },
  { key: "greenhouse",      label: "Greenhouse" },
  { key: "lever",           label: "Lever" },
  { key: "workable",        label: "Workable" },
  { key: "remoteok",        label: "RemoteOK" },
  { key: "weworkremotely",  label: "We Work Remotely" },
  { key: "ycjobs",          label: "YC Jobs" },
  { key: "mycareersfuture", label: "MyCareersFuture" },
  { key: "jobstreet_sg",    label: "JobStreet SG" },
  { key: "berlinstartupjobs", label: "Berlin Startup Jobs" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function healthColor(h: string) {
  if (h === "HEALTHY") return "text-emerald-600 dark:text-emerald-450";
  if (h === "DEGRADED") return "text-amber-600 dark:text-amber-450";
  return "text-destructive";
}
function healthDot(h: string) {
  if (h === "HEALTHY") return "bg-emerald-500";
  if (h === "DEGRADED") return "bg-amber-500";
  return "bg-destructive";
}
function logColor(level: string) {
  if (level === "error") return "text-destructive font-semibold";
  if (level === "warning") return "text-amber-600 dark:text-amber-400 font-semibold";
  return "text-foreground/80";
}
function logPrefix(level: string) {
  if (level === "error") return "ERR";
  if (level === "warning") return "WRN";
  return "INF";
}
function statusBadge(status: string) {
  const base = "px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide border";
  if (status === "IN_PROGRESS") return `${base} bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400`;
  if (status === "COMPLETED")   return `${base} bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400`;
  if (status === "FAILED")      return `${base} bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400`;
  return `${base} bg-muted text-muted-foreground border-border`;
}
function resultBadge(status: string) {
  const base = "px-2 py-0.5 rounded text-[10px] font-semibold border";
  if (status === "APPROVED")  return `${base} bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400`;
  if (status === "DISCARDED") return `${base} bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400`;
  return `${base} bg-muted text-muted-foreground border-border`;
}
function ago(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Tag input ────────────────────────────────────────────────────────────────

function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState("");
  const add = (raw: string) => {
    const tag = raw.trim();
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setInput("");
  };
  return (
    <div className="flex flex-wrap gap-1.5 p-2 bg-card border border-border rounded-lg min-h-[38px] transition-colors focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20">
      {value.map(t => (
        <span key={t} className="flex items-center gap-1 px-2.5 py-0.5 bg-primary/10 text-primary text-xs font-medium rounded-md border border-primary/10">
          {t}
          <button onClick={() => onChange(value.filter(x => x !== t))} className="text-muted-foreground hover:text-destructive ml-1">×</button>
        </span>
      ))}
      <input
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(input); } }}
        onBlur={() => add(input)}
        placeholder={value.length === 0 ? placeholder : ""}
        className="flex-1 min-w-[80px] bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/50"
      />
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, icon: Icon, children, defaultOpen = true }:
  { title: string; icon: React.ElementType; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border/80 rounded-lg overflow-hidden bg-card/30">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-muted/40 hover:bg-muted/80 transition-colors text-left border-b border-border/50"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground tracking-wide uppercase">
          <Icon className="size-3.5 text-muted-foreground" />
          {title}
        </div>
        {open ? <ChevronUp className="size-3 text-muted-foreground" /> : <ChevronDown className="size-3 text-muted-foreground" />}
      </button>
      {open && <div className="p-4 bg-card/60 space-y-3">{children}</div>}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">{children}</label>;
}

function SelectInput({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full bg-card border border-border rounded-md text-xs text-foreground px-2.5 py-1.5 outline-none hover:bg-muted/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ScraperPage() {
  const qc = useQueryClient();

  // Config state
  const [cfg, setCfg] = useState({
    jobTitles: [] as string[],
    skills: [] as string[],
    countries: [] as string[],
    excludedKeywords: [] as string[],
    visaPreference: "IGNORE",
    remotePreference: "ANY",
    experienceMin: "",
    experienceMax: "",
    companySizes: [] as string[],
    atsPlatforms: [] as string[],
    sources: ["greenhouse", "lever"] as string[],
  });

  // Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [running, setRunning]   = useState(false);
  const [tab, setTab]           = useState<"results" | "history">("results");
  const [selectedResults, setSelectedResults] = useState<Set<string>>(new Set());
  const [presetName, setPresetName]   = useState("");
  const [savingPreset, setSavingPreset] = useState(false);
  const [copiedUrl, setCopiedUrl]     = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // ── Data queries ────────────────────────────────────────────────────────────
  const { data: sourcesData } = useQuery({
    queryKey: ["scraper-sources"],
    queryFn: () => fetch("/api/scraper/sources").then(r => r.json()),
    refetchInterval: running ? 4000 : 30000,
  });

  const { data: presetsData, refetch: refetchPresets } = useQuery({
    queryKey: ["scraper-presets"],
    queryFn: () => fetch("/api/scraper/presets").then(r => r.json()),
  });

  const { data: logsData } = useQuery({
    queryKey: ["scraper-logs", sessionId],
    queryFn: () => sessionId ? fetch(`/api/scraper/logs?sessionId=${sessionId}`).then(r => r.json()) : null,
    enabled: !!sessionId,
    refetchInterval: running ? 1500 : false,
  });

  const { data: resultsData, refetch: refetchResults } = useQuery({
    queryKey: ["scraper-results", sessionId],
    queryFn: () => sessionId ? fetch(`/api/scraper/results?sessionId=${sessionId}`).then(r => r.json()) : null,
    enabled: !!sessionId,
    refetchInterval: running ? 3000 : false,
  });

  const { data: sessionData } = useQuery({
    queryKey: ["scraper-status", sessionId],
    queryFn: () => sessionId ? fetch(`/api/scraper/status?sessionId=${sessionId}`).then(r => r.json()) : null,
    enabled: !!sessionId,
    refetchInterval: running ? 2000 : false,
  });

  const { data: historyData } = useQuery({
    queryKey: ["scraper-sessions"],
    queryFn: () => fetch("/api/scraper/sessions").then(r => r.json()),
    refetchInterval: running ? 5000 : false,
  });

  const sources: SourceInfo[]  = sourcesData?.sources  ?? [];
  const presets: Preset[]      = presetsData?.presets   ?? [];
  const logs: LogEntry[]       = logsData?.logs         ?? [];
  const results: ScrapeResult[]= resultsData?.results   ?? [];
  const session: Session | null = sessionData?.session  ?? null;
  const history: Session[]     = historyData?.sessions  ?? [];

  // Auto-update running state
  useEffect(() => {
    if (session && session.status !== "IN_PROGRESS") setRunning(false);
  }, [session]);

  // Auto-initialize to latest session
  useEffect(() => {
    if (!sessionId && history.length > 0) {
      setSessionId(history[0].id);
    }
  }, [history, sessionId]);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs.length]);

  // ── Actions ─────────────────────────────────────────────────────────────────
  const startScraping = async () => {
    try {
      const res = await fetch("/api/scraper/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: cfg }),
      });
      const data = await res.json();
      if (data.sessionId) { setSessionId(data.sessionId); setRunning(true); setTab("results"); }
    } catch (e) { console.error(e); }
  };

  const stopScraping = async () => {
    if (!sessionId) return;
    await fetch("/api/scraper/stop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    setRunning(false);
    qc.invalidateQueries({ queryKey: ["scraper-status", sessionId] });
  };

  const loadPreset = (preset: Preset) => {
    const c = preset.config;
    setCfg({
      jobTitles:       c.jobTitles        ?? [],
      skills:          c.skills           ?? [],
      countries:       c.countries        ?? [],
      excludedKeywords:c.excludedKeywords ?? [],
      visaPreference:  c.visaPreference   ?? "IGNORE",
      remotePreference:c.remotePreference ?? "ANY",
      experienceMin:   c.experienceMin    ?? "",
      experienceMax:   c.experienceMax    ?? "",
      companySizes:    c.companySizes     ?? [],
      atsPlatforms:    c.atsPlatforms     ?? [],
      sources:         c.sources          ?? ["greenhouse", "lever"],
    });
  };

  const savePreset = async () => {
    if (!presetName.trim()) return;
    setSavingPreset(true);
    await fetch("/api/scraper/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: presetName, config: cfg }),
    });
    await refetchPresets();
    setPresetName("");
    setSavingPreset(false);
  };

  const clearResults = async () => {
    if (!sessionId) return;
    await fetch(`/api/scraper/results?sessionId=${sessionId}`, { method: "DELETE" });
    refetchResults();
  };

  const performAction = async (action: "approve" | "discard" | "blacklist") => {
    const ids = [...selectedResults];
    if (!ids.length) return;
    await fetch("/api/scraper/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ids }),
    });
    setSelectedResults(new Set());
    refetchResults();
  };

  const toggleSource = (key: string) => {
    setCfg(c => ({
      ...c,
      sources: c.sources.includes(key) ? c.sources.filter(s => s !== key) : [...c.sources, key],
    }));
  };

  const toggleResult = (id: string) => {
    setSelectedResults(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleAllResults = () => {
    const pending = results.filter(r => r.status === "PENDING").map(r => r.id);
    if (selectedResults.size === pending.length) setSelectedResults(new Set());
    else setSelectedResults(new Set(pending));
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 1500);
  };

  // ── Pipeline stage indicator ──────────────────────────────────────────────
  const stages = ["Init", "Scraping", "Parsing", "Dedup", "Staging"];
  const currentStage = running
    ? logs.length < 2 ? 0
      : logs.some(l => l.message.includes("Dedup") || l.message.includes("duplicate")) ? 3
      : logs.some(l => l.message.includes("Parsing") || l.message.includes("Filter")) ? 2
      : logs.some(l => l.message.includes("raw jobs")) ? 1
      : 0
    : session?.status === "COMPLETED" ? 4 : -1;

  const pendingCount  = results.filter(r => r.status === "PENDING").length;
  const approvedCount = results.filter(r => r.status === "APPROVED").length;
  const discardCount  = results.filter(r => r.status === "DISCARDED").length;
  const dupCount      = results.filter(r => r.isDuplicate).length;

  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div className="h-full overflow-y-auto bg-background text-foreground font-sans text-sm">

      {/* ── Top Command Bar ─────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 flex items-center gap-2.5 px-6 py-3 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="flex items-center gap-2 mr-2 shrink-0">
          <div className="size-2 rounded-full bg-primary animate-pulse" />
          <span className="text-xs font-semibold text-foreground tracking-wider">SOURCING ENGINE</span>
        </div>

        <div className="h-4 w-px bg-border/80" />

        {!running ? (
          <button
            onClick={startScraping}
            disabled={cfg.sources.length === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-muted disabled:text-muted-foreground/50 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Play className="size-3 fill-current" /> Start Scraping
          </button>
        ) : (
          <button
            onClick={stopScraping}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Square className="size-3 fill-current" /> Stop
          </button>
        )}

        <button
          onClick={clearResults}
          disabled={!sessionId}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium rounded-lg transition-all disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="size-3" /> Clear Results
        </button>

        <div className="h-4 w-px bg-border/80" />

        {/* Preset save */}
        <input
          value={presetName}
          onChange={e => setPresetName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && savePreset()}
          placeholder="Preset name…"
          className="w-40 bg-card border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <button
          onClick={savePreset}
          disabled={!presetName.trim() || savingPreset}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-card hover:bg-muted hover:border-border-strong text-muted-foreground hover:text-foreground text-xs font-medium rounded-lg transition-all disabled:opacity-40 cursor-pointer"
        >
          {savingPreset ? <Loader2 className="size-3 animate-spin" /> : <Save className="size-3" />} Save
        </button>

        {/* Preset loader */}
        <select
          onChange={e => { const p = presets.find(x => x.id === e.target.value); if (p) loadPreset(p); e.target.value = ""; }}
          defaultValue=""
          className="bg-card border border-border text-foreground hover:bg-muted/50 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all cursor-pointer"
        >
          <option value="" disabled>Load preset…</option>
          {presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>

        <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground/80 font-medium">
          {session && (
            <>
              <span className={statusBadge(session.status)}>{session.status.replace("_", " ")}</span>
              <span>{session.jobsDiscovered} staged</span>
              <span>{session.duplicatesRemoved} dupes</span>
              <span>{session.failedSources} failed</span>
            </>
          )}
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      <div className="flex gap-0 h-[calc(100vh-50px)]">

        {/* ── LEFT COLUMN – Config ─────────────────────────────────────────── */}
        <div className="w-80 shrink-0 border-r border-border bg-muted/10 overflow-y-auto p-4 space-y-4">

          <Section title="Search Configuration" icon={Filter}>
            <div className="space-y-3">
              <div>
                <FieldLabel>Job Titles</FieldLabel>
                <TagInput value={cfg.jobTitles} onChange={v => setCfg(c => ({ ...c, jobTitles: v }))} placeholder="e.g. Product Designer" />
              </div>
              <div>
                <FieldLabel>Skills</FieldLabel>
                <TagInput value={cfg.skills} onChange={v => setCfg(c => ({ ...c, skills: v }))} placeholder="e.g. Figma" />
              </div>
              <div>
                <FieldLabel>Countries / Regions</FieldLabel>
                <TagInput value={cfg.countries} onChange={v => setCfg(c => ({ ...c, countries: v }))} placeholder="e.g. Singapore" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Exp Min (yrs)</FieldLabel>
                  <input
                    type="number" min={0} value={cfg.experienceMin}
                    onChange={e => setCfg(c => ({ ...c, experienceMin: e.target.value }))}
                    className="w-full bg-card border border-border rounded-lg text-xs text-foreground px-3 py-2 outline-none hover:bg-muted/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                    placeholder="0"
                  />
                </div>
                <div>
                  <FieldLabel>Exp Max (yrs)</FieldLabel>
                  <input
                    type="number" min={0} value={cfg.experienceMax}
                    onChange={e => setCfg(c => ({ ...c, experienceMax: e.target.value }))}
                    className="w-full bg-card border border-border rounded-lg text-xs text-foreground px-3 py-2 outline-none hover:bg-muted/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                    placeholder="10"
                  />
                </div>
              </div>
              <div>
                <FieldLabel>Visa Sponsorship</FieldLabel>
                <SelectInput value={cfg.visaPreference} onChange={v => setCfg(c => ({ ...c, visaPreference: v }))} options={[
                  { value: "IGNORE", label: "Any (ignore)" },
                  { value: "PREFERRED", label: "Preferred" },
                  { value: "REQUIRED", label: "Required" },
                ]} />
              </div>
              <div>
                <FieldLabel>Work Mode</FieldLabel>
                <SelectInput value={cfg.remotePreference} onChange={v => setCfg(c => ({ ...c, remotePreference: v }))} options={[
                  { value: "ANY", label: "Any" },
                  { value: "REMOTE_ONLY", label: "Remote only" },
                  { value: "HYBRID", label: "Hybrid" },
                  { value: "ONSITE", label: "On-site" },
                ]} />
              </div>
              <div>
                <FieldLabel>Excluded Keywords</FieldLabel>
                <TagInput value={cfg.excludedKeywords} onChange={v => setCfg(c => ({ ...c, excludedKeywords: v }))} placeholder="e.g. unpaid, intern" />
              </div>
            </div>
          </Section>

          <Section title="Source Selection" icon={Layers}>
            <div className="space-y-1.5">
              {ALL_SOURCES.map(s => {
                const src = sources.find(x => x.platform === s.key);
                const enabled = cfg.sources.includes(s.key);
                return (
                  <div
                    key={s.key}
                    onClick={() => toggleSource(s.key)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer border transition-all ${
                      enabled 
                        ? "bg-primary/5 border-primary/20 text-foreground font-medium" 
                        : "hover:bg-muted/65 border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`size-1.5 rounded-full ${enabled ? "bg-primary animate-pulse" : "bg-muted-foreground/50"}`} />
                      <span className="text-xs">{s.label}</span>
                    </div>
                    {src && (
                      <div className="flex items-center gap-1.5">
                        <div className={`size-1.5 rounded-full ${healthDot(src.health)}`} />
                        <span className={`text-[10px] font-semibold ${healthColor(src.health)}`}>{src.health}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>

          {/* Presets list */}
          <Section title="Saved Presets" icon={FolderOpen} defaultOpen={false}>
            {presets.length === 0 ? (
              <p className="text-xs text-muted-foreground/60 py-2 text-center">No presets saved yet.</p>
            ) : (
              <div className="space-y-1">
                {presets.map(p => (
                  <div key={p.id} className="flex items-center justify-between px-2.5 py-2 hover:bg-muted/50 rounded-lg group transition-colors">
                    <span className="text-xs text-foreground/90 truncate font-medium">{p.name}</span>
                    <button
                      onClick={() => loadPreset(p)}
                      className="text-[10px] text-primary hover:underline opacity-0 group-hover:opacity-100 transition-all font-semibold cursor-pointer"
                    >
                      Load
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        {/* ── RIGHT COLUMN ─────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Pipeline Progress Bar */}
          <div className="border-b border-border px-6 py-4 bg-card/30">
            <div className="flex items-center gap-0">
              {stages.map((stage, i) => {
                const done   = currentStage > i;
                const active = currentStage === i && running;
                return (
                  <div key={stage} className="flex items-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all ${
                        done   ? "bg-emerald-500 border-emerald-500 text-white" :
                        active ? "border-primary text-primary font-bold animate-pulse ring-2 ring-primary/10" :
                                 "border-border text-muted-foreground/60"
                      }`}>
                        {done ? "✓" : i + 1}
                      </div>
                      <span className={`text-[10px] ${done ? "text-emerald-600 dark:text-emerald-450 font-medium" : active ? "text-primary font-semibold" : "text-muted-foreground/50"}`}>{stage}</span>
                    </div>
                    {i < stages.length - 1 && (
                      <div className={`w-8 h-px mx-1 mb-4 transition-colors ${done ? "bg-emerald-500" : "bg-border"}`} />
                    )}
                  </div>
                );
              })}

              {/* Stats */}
              <div className="ml-auto flex items-center gap-4">
                {[
                  { label: "Staged",    value: session?.jobsDiscovered  ?? 0, color: "text-emerald-600 dark:text-emerald-400" },
                  { label: "Dupes",     value: session?.duplicatesRemoved ?? 0, color: "text-amber-600 dark:text-amber-400" },
                  { label: "Failed src",value: session?.failedSources   ?? 0, color: "text-destructive" },
                  { label: "Pending",   value: pendingCount,  color: "text-primary/80" },
                  { label: "Approved",  value: approvedCount, color: "text-emerald-600 dark:text-emerald-400" },
                ].map(stat => (
                  <div key={stat.label} className="flex flex-col items-center">
                    <span className={`text-base font-bold font-mono ${stat.color}`}>{stat.value}</span>
                    <span className="text-[10px] text-muted-foreground/60">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Logs Terminal */}
          <div className="border-b border-border bg-card flex flex-col" style={{ height: "220px" }}>
            <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/40 shrink-0">
              <Terminal className="size-3 text-muted-foreground/80" />
              <span className="text-[10px] font-semibold text-foreground uppercase tracking-wide">Live Console</span>
              {running && <Loader2 className="size-3 text-primary animate-spin ml-1" />}
              <span className="ml-auto text-[10px] text-muted-foreground/60">{logs.length} entries</span>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1 bg-muted/15 font-mono">
              {logs.length === 0 ? (
                <p className="text-muted-foreground/60 text-xs py-4 text-center">
                  {sessionId ? "Waiting for logs…" : "Start a scrape to see live output here."}
                </p>
              ) : (
                logs.map(log => (
                  <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-[10px] text-muted-foreground/50 shrink-0 mt-0.5">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                    <span className={`text-[10px] shrink-0 mt-0.5 ${logColor(log.level)}`}>
                      [{logPrefix(log.level)}]
                    </span>
                    {log.source && (
                      <span className="text-[10px] text-primary/70 shrink-0 mt-0.5">[{log.source}]</span>
                    )}
                    <span className={`text-xs ${logColor(log.level)} break-all`}>{log.message}</span>
                  </div>
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          </div>

          {/* Results / History tabs */}
          <div className="flex items-center gap-0 border-b border-border bg-muted/20 shrink-0 px-4">
            {(["results", "history"] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  tab === t
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "results" ? <List className="size-3" /> : <History className="size-3" />}
                {t === "results" ? `Results Preview (${results.length})` : `Scrape History`}
              </button>
            ))}

            {tab === "results" && selectedResults.size > 0 && (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">{selectedResults.size} selected</span>
                <button onClick={() => performAction("approve")} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold rounded-md transition-all cursor-pointer">Approve</button>
                <button onClick={() => performAction("discard")} className="px-2.5 py-1 bg-destructive hover:bg-destructive/90 text-white text-[10px] font-semibold rounded-md transition-all cursor-pointer">Discard</button>
                <button onClick={() => performAction("blacklist")} className="px-2.5 py-1 border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-[10px] rounded-md transition-all cursor-pointer">Blacklist</button>
              </div>
            )}
          </div>

          {/* Results Table */}
          {tab === "results" && (
            <div className="flex-1 overflow-auto">
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <Database className="size-8 text-muted-foreground/30 mb-3" />
                  <p className="text-sm font-semibold text-muted-foreground">No results yet.</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Configure your sources and start scraping.</p>
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm border-b border-border z-10">
                    <tr>
                      <th className="w-8 px-4 py-2.5 text-left">
                        <input
                          type="checkbox"
                          checked={selectedResults.size === results.filter(r => r.status === "PENDING").length && results.filter(r => r.status === "PENDING").length > 0}
                          onChange={toggleAllResults}
                          className="accent-primary"
                        />
                      </th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Title</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Company</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Location</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Source</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Status</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Flags</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r, i) => (
                      <tr
                        key={r.id}
                        className={`border-b border-border/60 transition-all duration-150 ${
                          selectedResults.has(r.id) ? "bg-primary/5" : i % 2 === 0 ? "bg-background" : "bg-muted/5"
                        } hover:bg-muted/30`}
                      >
                        <td className="px-4 py-2.5">
                          {r.status === "PENDING" && (
                            <input
                              type="checkbox"
                              checked={selectedResults.has(r.id)}
                              onChange={() => toggleResult(r.id)}
                              className="accent-primary"
                            />
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-foreground max-w-[180px] truncate">{r.title}</td>
                        <td className="px-4 py-2.5 text-muted-foreground max-w-[140px] truncate">{r.companyName}</td>
                        <td className="px-4 py-2.5 text-muted-foreground/80 max-w-[120px] truncate">
                          {r.isRemote ? <span className="text-emerald-600 dark:text-emerald-450 font-semibold">Remote</span> : r.location}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1.5 items-center max-w-[200px]">
                            {getPrioritizedChannels(r).map(ch => (
                              <a
                                key={ch.url}
                                href={ch.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={ch.label}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-all ${
                                  ch.type === "ats"
                                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-600 hover:text-white dark:text-emerald-450"
                                    : ch.type === "careers"
                                    ? "bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500 hover:text-white dark:text-blue-400"
                                    : ch.type === "recruiter"
                                    ? "bg-purple-500/10 text-purple-600 border-purple-500/20 hover:bg-purple-500 hover:text-white dark:text-purple-400"
                                    : "bg-muted text-muted-foreground border-border hover:bg-primary/10 hover:text-primary"
                                }`}
                              >
                                {ch.type === "ats" ? (
                                  <Zap className="size-2.5 shrink-0" />
                                ) : ch.type === "careers" ? (
                                  <Briefcase className="size-2.5 shrink-0" />
                                ) : ch.type === "recruiter" ? (
                                  <Users className="size-2.5 shrink-0" />
                                ) : (
                                  <ExternalLink className="size-2.5 shrink-0" />
                                )}
                                <span className="truncate max-w-[90px]">{ch.label}</span>
                              </a>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={resultBadge(r.status)}>{r.status}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          {r.isDuplicate && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 border border-amber-500/20 dark:text-amber-450 rounded text-[10px] font-semibold tracking-wide">DUPE</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => copyUrl(r.originalUrl)}
                              title="Copy URL"
                              className="p-1 hover:bg-muted text-muted-foreground hover:text-primary rounded transition-all cursor-pointer"
                            >
                              {copiedUrl === r.originalUrl ? <Check className="size-3 text-emerald-600 dark:text-emerald-450" /> : <Copy className="size-3" />}
                            </button>
                            <a href={r.originalUrl} target="_blank" rel="noopener noreferrer"
                              className="p-1 hover:bg-muted text-muted-foreground hover:text-primary rounded transition-all">
                              <ExternalLink className="size-3" />
                            </a>
                            {r.status === "PENDING" && (
                              <>
                                <button className="px-2 py-0.5 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-emerald-500/20 rounded text-[10px] font-semibold transition-all cursor-pointer"
                                  onClick={() => { setSelectedResults(new Set([r.id])); performAction("approve"); }}>✓</button>
                                <button className="px-2 py-0.5 bg-red-500/10 hover:bg-red-600 text-red-600 hover:text-white border border-red-500/20 rounded text-[10px] font-semibold transition-all cursor-pointer"
                                  onClick={() => { setSelectedResults(new Set([r.id])); performAction("discard"); }}>✕</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* History Tab */}
          {tab === "history" && (
            <div className="flex-1 overflow-auto">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <History className="size-8 text-muted-foreground/30 mb-3" />
                  <p className="text-sm font-semibold text-muted-foreground">No scrape history yet.</p>
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm border-b border-border z-10">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Session</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Status</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Staged</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Dupes</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Failed Src</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">When</th>
                      <th className="px-4 py-2.5 text-left text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Load</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((s, i) => (
                      <tr key={s.id} className={`border-b border-border/60 ${i % 2 === 0 ? "bg-background" : "bg-muted/5"} hover:bg-muted/30 transition-colors`}>
                        <td className="px-4 py-2.5 text-muted-foreground/60 font-mono text-[10px]">{s.id.slice(0, 8)}…</td>
                        <td className="px-4 py-2.5"><span className={statusBadge(s.status)}>{s.status.replace("_", " ")}</span></td>
                        <td className="px-4 py-2.5 text-emerald-600 dark:text-emerald-450 font-bold">{s.jobsDiscovered}</td>
                        <td className="px-4 py-2.5 text-amber-600 dark:text-amber-400">{s.duplicatesRemoved}</td>
                        <td className="px-4 py-2.5 text-destructive font-medium">{s.failedSources}</td>
                        <td className="px-4 py-2.5 text-muted-foreground/80">{ago(s.createdAt)}</td>
                        <td className="px-4 py-2.5">
                          <button
                            onClick={() => { setSessionId(s.id); setTab("results"); }}
                            className="text-[10px] text-primary hover:underline font-semibold cursor-pointer"
                          >
                            View Results
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
