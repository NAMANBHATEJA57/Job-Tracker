"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useCallback } from "react";
import {
  Upload, FileText, Layers, Tag, Clock, Briefcase, GraduationCap,
  Code2, Palette, Search, Wrench, Star, ChevronDown, ChevronUp,
  Trash2, Plus, X, CheckCircle, Loader2, UploadCloud, Link2,
  Database, Users, TrendingUp, Eye, EyeOff,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ParsedData {
  id: string;
  rawText?: string;
  basicInfo?: { name?: string; email?: string; phone?: string; linkedinUrl?: string; portfolioUrl?: string; location?: string };
  roles?: { currentRole?: string; previousRoles?: string[]; roleTitles?: string[]; seniority?: string; industries?: string[] };
  skills?: { designTools?: string[]; uxSkills?: string[]; researchSkills?: string[]; productSkills?: string[]; technicalSkills?: string[]; aiProductKeywords?: string[]; tools?: string[] };
  experience?: { yearsOfExperience?: number; companiesWorkedAt?: string[]; industries?: string[] };
  education?: { degree?: string; university?: string; specialization?: string; graduationYear?: string }[];
  keywords?: string[];
  tags?: string[];
  createdAt: string;
}

interface ResumeVersion { id: string; resumeId: string; name: string; version: number; fileUrl: string; createdAt: string; parsedData?: ParsedData | null }
interface Resume { id: string; name: string; createdAt: string; versions: ResumeVersion[] }
interface DatasetResponse { skills: Record<string, string[]>; roles: string[] }

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SKILL_CATEGORY_META: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  designTools: { label: "Design Tools", icon: <Palette className="size-3.5" />, color: "bg-violet-500/15 text-violet-400 border-violet-500/20" },
  uxSkills: { label: "UX Skills", icon: <Star className="size-3.5" />, color: "bg-blue-500/15 text-blue-400 border-blue-500/20" },
  researchSkills: { label: "Research", icon: <Search className="size-3.5" />, color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20" },
  productSkills: { label: "Product", icon: <TrendingUp className="size-3.5" />, color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  technicalSkills: { label: "Technical", icon: <Code2 className="size-3.5" />, color: "bg-orange-500/15 text-orange-400 border-orange-500/20" },
  aiProductKeywords: { label: "AI & Product", icon: <Wrench className="size-3.5" />, color: "bg-pink-500/15 text-pink-400 border-pink-500/20" },
  tools: { label: "Tools", icon: <Wrench className="size-3.5" />, color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20" },
  industries: { label: "Industries", icon: <Briefcase className="size-3.5" />, color: "bg-slate-500/15 text-slate-300 border-slate-500/20" },
};

function SkillPill({ skill, category }: { skill: string; category?: string }) {
  const meta = category ? SKILL_CATEGORY_META[category] : undefined;
  const color = meta?.color ?? "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${color}`}>
      {skill}
    </span>
  );
}

function SectionTag({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
      {icon}
      {label}
    </div>
  );
}

function UploadPanel({ onSuccess }: { onSuccess: () => void }) {
  const [driveLink, setDriveLink] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const { data: resumesData } = useQuery<{ resumes: Resume[] }>({
    queryKey: ["resumes"],
    queryFn: () => fetch("/api/resumes").then(r => r.json()),
  });
  const existingResumes = resumesData?.resumes ?? [];

  const handleSubmit = async () => {
    if (!driveLink) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("driveLink", driveLink);
      if (resumeId) fd.append("resumeId", resumeId);
      if (resumeName) fd.append("resumeName", resumeName);
      fd.append("name", resumeName || "Resume Link");

      const res = await fetch("/api/resumes/parse", { method: "POST", body: fd });
      const json = await res.json();
      if (json.success) {
        setDriveLink("");
        setResumeName("");
        setResumeId("");
        onSuccess();
      } else {
        alert("Error: " + json.error);
      }
    } catch (e) {
      console.error(e);
      alert("Submission failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-lg bg-primary/10">
          <Link2 className="size-4 text-primary" />
        </div>
        <div>
          <h2 className="text-sm font-semibold">Link Resume</h2>
          <p className="text-xs text-muted-foreground">Google Drive or Notion link</p>
        </div>
      </div>

      <div className="relative">
        <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
        <input
          type="url"
          placeholder="Google Drive / Notion link..."
          value={driveLink}
          onChange={e => setDriveLink(e.target.value)}
          className="w-full pl-8 pr-3 py-2.5 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
          suppressHydrationWarning
        />
      </div>

      {/* Options */}
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground block mb-1">Resume Name (optional)</label>
          <input
            type="text"
            placeholder="e.g. Senior Product Designer Resume"
            value={resumeName}
            onChange={e => setResumeName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            suppressHydrationWarning
          />
        </div>
        {existingResumes.length > 0 && (
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">Add as version of existing resume (optional)</label>
            <select
              value={resumeId}
              onChange={e => setResumeId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">-- Create new resume --</option>
              {existingResumes.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <button
        onClick={handleSubmit}
        disabled={isUploading || !driveLink}
        className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
      >
        {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
        {isUploading ? "Linking & Processing..." : "Link & Process Resume"}
      </button>
    </div>
  );
}

// ─── Aggregated Career Dataset ────────────────────────────────────────────────

function CareerDataset() {
  const { data, isLoading } = useQuery<DatasetResponse>({
    queryKey: ["resumeDataset"],
    queryFn: () => fetch("/api/resumes/dataset").then(r => r.json()),
  });
  const [showAll, setShowAll] = useState(false);

  if (isLoading) return <div className="rounded-2xl border border-border bg-card p-6 animate-pulse h-48" />;

  const totalSkills = Object.values(data?.skills ?? {}).flat().length;
  const totalRoles = data?.roles?.length ?? 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <Database className="size-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Career Profile Dataset</h2>
            <p className="text-xs text-muted-foreground">Aggregated across all resume versions</p>
          </div>
        </div>
        <div className="flex gap-3 text-xs font-medium">
          <span className="px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400">{totalSkills} skills</span>
          <span className="px-2 py-1 rounded-full bg-blue-500/10 text-blue-400">{totalRoles} roles</span>
        </div>
      </div>

      {totalSkills === 0 && totalRoles === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">Upload a resume to build your career dataset.</p>
      ) : (
        <>
          {/* Roles */}
          {data?.roles && data.roles.length > 0 && (
            <div>
              <SectionTag icon={<Users className="size-3.5" />} label="Role History" />
              <div className="flex flex-wrap gap-1.5">
                {data.roles.map(r => (
                  <span key={r} className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px] font-medium">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Skills by category */}
          <div className="space-y-3">
            {Object.entries(data?.skills ?? {})
              .filter(([, v]) => v.length > 0)
              .map(([cat, skillList]) => {
                const meta = SKILL_CATEGORY_META[cat];
                if (!meta) return null;
                const display = showAll ? skillList : skillList.slice(0, 8);
                return (
                  <div key={cat}>
                    <SectionTag icon={meta.icon} label={meta.label} />
                    <div className="flex flex-wrap gap-1.5">
                      {display.map(s => <SkillPill key={s} skill={s} category={cat} />)}
                      {!showAll && skillList.length > 8 && (
                        <span className="text-[11px] text-muted-foreground font-medium self-center">+{skillList.length - 8} more</span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {totalSkills > 30 && (
            <button
              onClick={() => setShowAll(v => !v)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {showAll ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              {showAll ? "Show less" : "Show all skills"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ─── Version Parsed Data Viewer ───────────────────────────────────────────────

type Tab = "overview" | "skills" | "experience" | "education" | "raw";

function ParsedDataViewer({ version, onTagsUpdate }: { version: ResumeVersion; onTagsUpdate: () => void }) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [tagInput, setTagInput] = useState("");
  const [isSavingTags, setIsSavingTags] = useState(false);
  const pd = version.parsedData;

  if (!pd) {
    return <p className="text-xs text-muted-foreground px-4 py-3">No parsed data for this version.</p>;
  }

  const tags: string[] = Array.isArray(pd.tags) ? pd.tags : [];

  const addTag = async () => {
    if (!tagInput.trim() || tags.includes(tagInput.trim())) { setTagInput(""); return; }
    const newTags = [...tags, tagInput.trim()];
    setTagInput("");
    setIsSavingTags(true);
    await fetch(`/api/resumes/versions/${version.id}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: newTags }),
    });
    setIsSavingTags(false);
    onTagsUpdate();
  };

  const removeTag = async (tag: string) => {
    const newTags = tags.filter(t => t !== tag);
    setIsSavingTags(true);
    await fetch(`/api/resumes/versions/${version.id}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: newTags }),
    });
    setIsSavingTags(false);
    onTagsUpdate();
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "skills", label: "Skills" },
    { id: "experience", label: "Experience" },
    { id: "education", label: "Education" },
    { id: "raw", label: "Raw Text" },
  ];

  return (
    <div className="mt-4 rounded-xl border border-border bg-background/50">
      {/* Tab bar */}
      <div className="flex border-b border-border px-1 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-2.5 text-[11px] font-semibold shrink-0 border-b-2 transition-colors
              ${activeTab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4">
        {/* Tags */}
        <div>
          <SectionTag icon={<Tag className="size-3.5" />} label="Tags" />
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tags.map(tag => (
              <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border text-[11px]">
                {tag}
                <button onClick={() => removeTag(tag)} className="hover:text-destructive">
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add tag..."
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") addTag(); }}
              className="flex-1 px-2 py-1 text-xs border border-border rounded-lg bg-background focus:outline-none focus:ring-1 focus:ring-primary/50"
              suppressHydrationWarning
            />
            <button
              onClick={addTag}
              disabled={isSavingTags || !tagInput.trim()}
              className="px-2 py-1 bg-secondary text-secondary-foreground rounded-lg text-xs hover:bg-secondary/80 disabled:opacity-50 transition-colors"
            >
              {isSavingTags ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}
            </button>
          </div>
        </div>

        {/* Overview tab */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            {pd.basicInfo && (
              <div>
                <SectionTag icon={<FileText className="size-3.5" />} label="Basic Info" />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {pd.basicInfo.name && <div><span className="text-muted-foreground">Name: </span>{pd.basicInfo.name}</div>}
                  {pd.basicInfo.email && <div><span className="text-muted-foreground">Email: </span>{pd.basicInfo.email}</div>}
                  {pd.basicInfo.phone && <div><span className="text-muted-foreground">Phone: </span>{pd.basicInfo.phone}</div>}
                  {pd.basicInfo.location && <div><span className="text-muted-foreground">Location: </span>{pd.basicInfo.location}</div>}
                  {pd.basicInfo.linkedinUrl && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground">LinkedIn: </span>
                      <a href={pd.basicInfo.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                        {pd.basicInfo.linkedinUrl}
                      </a>
                    </div>
                  )}
                  {pd.basicInfo.portfolioUrl && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Portfolio: </span>
                      <a href={pd.basicInfo.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                        {pd.basicInfo.portfolioUrl}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
            {pd.roles && (
              <div>
                <SectionTag icon={<Briefcase className="size-3.5" />} label="Roles" />
                <div className="space-y-1 text-xs">
                  {pd.roles.currentRole && <div><span className="text-muted-foreground">Current: </span><span className="font-medium">{pd.roles.currentRole}</span></div>}
                  {pd.roles.seniority && <div><span className="text-muted-foreground">Seniority: </span>{pd.roles.seniority}</div>}
                  {pd.roles.roleTitles && pd.roles.roleTitles.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {pd.roles.roleTitles.map(r => (
                        <span key={r} className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px]">{r}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            {pd.keywords && pd.keywords.length > 0 && (
              <div>
                <SectionTag icon={<Search className="size-3.5" />} label="Keywords" />
                <div className="flex flex-wrap gap-1">
                  {pd.keywords.slice(0, 20).map(k => (
                    <span key={k} className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border text-[11px]">{k}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Skills tab */}
        {activeTab === "skills" && pd.skills && (
          <div className="space-y-4">
            {Object.entries(pd.skills).filter(([, v]) => Array.isArray(v) && v.length > 0).map(([cat, list]) => {
              const meta = SKILL_CATEGORY_META[cat];
              if (!meta) return null;
              return (
                <div key={cat}>
                  <SectionTag icon={meta.icon} label={meta.label} />
                  <div className="flex flex-wrap gap-1.5">
                    {(list as string[]).map(s => <SkillPill key={s} skill={s} category={cat} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Experience tab */}
        {activeTab === "experience" && pd.experience && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-muted/30 border border-border">
                <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-1">Years of Experience</p>
                <p className="text-2xl font-bold">{pd.experience.yearsOfExperience ?? 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30 border border-border">
                <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-1">Companies Worked At</p>
                <p className="text-2xl font-bold">{pd.experience.companiesWorkedAt?.length ?? 0}</p>
              </div>
            </div>
            {pd.experience.companiesWorkedAt && pd.experience.companiesWorkedAt.length > 0 && (
              <div>
                <SectionTag icon={<Briefcase className="size-3.5" />} label="Companies" />
                <div className="space-y-1">
                  {pd.experience.companiesWorkedAt.map(c => (
                    <div key={c} className="flex items-center gap-2 text-xs py-1 border-b border-border last:border-0">
                      <div className="size-1.5 rounded-full bg-primary flex-shrink-0" />
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {pd.experience.industries && pd.experience.industries.length > 0 && (
              <div>
                <SectionTag icon={<TrendingUp className="size-3.5" />} label="Industries" />
                <div className="flex flex-wrap gap-1.5">
                  {pd.experience.industries.map(i => <SkillPill key={i} skill={i} category="industries" />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Education tab */}
        {activeTab === "education" && (
          <div className="space-y-3">
            {(!pd.education || pd.education.length === 0) ? (
              <p className="text-xs text-muted-foreground">No education data extracted.</p>
            ) : (
              pd.education.map((edu, i) => (
                <div key={i} className="p-3 rounded-xl bg-muted/30 border border-border text-xs space-y-1">
                  {edu.degree && <p className="font-semibold">{edu.degree}</p>}
                  {edu.university && <p className="text-muted-foreground">{edu.university}</p>}
                  {edu.specialization && <p>{edu.specialization}</p>}
                  {edu.graduationYear && <p className="text-muted-foreground">{edu.graduationYear}</p>}
                </div>
              ))
            )}
          </div>
        )}

        {/* Raw text tab */}
        {activeTab === "raw" && (
          <pre className="text-[10px] text-muted-foreground bg-muted/30 rounded-xl p-3 overflow-auto max-h-64 whitespace-pre-wrap font-mono leading-relaxed border border-border">
            {pd.rawText || "Raw text not available."}
          </pre>
        )}
      </div>
    </div>
  );
}

// ─── Resume Card with Version Timeline ────────────────────────────────────────

function ResumeCard({ resume, onDelete, onRefresh }: { resume: Resume; onDelete: (id: string) => void; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    resume.versions[0]?.id ?? null
  );

  const selectedVersion = resume.versions.find(v => v.id === selectedVersionId);

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <FileText className="size-4 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">{resume.name}</h3>
            <p className="text-xs text-muted-foreground">
              {resume.versions.length} version{resume.versions.length !== 1 ? "s" : ""} ·{" "}
              {new Date(resume.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onDelete(resume.id)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="size-3.5" />
          </button>
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        </div>
      </div>

      {/* Quick skill pills from latest version */}
      {!expanded && resume.versions[0]?.parsedData?.skills && (
        <div className="px-5 pb-4 flex flex-wrap gap-1">
          {[
            ...(resume.versions[0].parsedData.skills.designTools ?? []),
            ...(resume.versions[0].parsedData.skills.uxSkills ?? []),
            ...(resume.versions[0].parsedData.skills.technicalSkills ?? []),
          ].slice(0, 6).map(s => (
            <span key={s} className="px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded text-[10px]">{s}</span>
          ))}
          {resume.versions[0]?.parsedData?.experience?.yearsOfExperience ? (
            <span className="px-1.5 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-medium">
              {resume.versions[0].parsedData.experience.yearsOfExperience}y exp
            </span>
          ) : null}
        </div>
      )}

      {/* Expanded: Version timeline + parsed data viewer */}
      {expanded && (
        <div className="border-t border-border px-5 pb-5 pt-4">
          {/* Version timeline */}
          {resume.versions.length > 0 && (
            <div className="mb-4">
              <SectionTag icon={<Clock className="size-3.5" />} label="Version Timeline" />
              <div className="flex flex-col gap-2">
                {resume.versions.map(v => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVersionId(v.id)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-left transition-all border
                      ${selectedVersionId === v.id
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border hover:bg-muted/40 text-muted-foreground"}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`size-1.5 rounded-full ${selectedVersionId === v.id ? "bg-primary" : "bg-border"}`} />
                      <span className="font-medium">{v.name}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px]">v{v.version}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.parsedData && <CheckCircle className="size-3.5 text-emerald-400" />}
                      <span className="text-[10px]">{new Date(v.createdAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Parsed data viewer for selected version */}
          {selectedVersion && (
            <ParsedDataViewer version={selectedVersion} onTagsUpdate={onRefresh} />
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ResumesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<{ resumes: Resume[] }>({
    queryKey: ["resumes"],
    queryFn: () => fetch("/api/resumes").then(r => r.json()),
  });

  const resumes = data?.resumes ?? [];

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this resume and all its versions?")) return;
    await fetch(`/api/resumes/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["resumes"] });
    queryClient.invalidateQueries({ queryKey: ["resumeDataset"] });
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["resumes"] });
    queryClient.invalidateQueries({ queryKey: ["resumeDataset"] });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto p-6 space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resume Archive</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Structured career data repository — parsed, versioned &amp; persistent.
          </p>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Resumes", value: resumes.length, icon: <FileText className="size-4 text-primary" /> },
            { label: "Total Versions", value: resumes.reduce((acc, r) => acc + r.versions.length, 0), icon: <Layers className="size-4 text-blue-400" /> },
            { label: "Parsed Profiles", value: resumes.reduce((acc, r) => acc + r.versions.filter(v => v.parsedData).length, 0), icon: <CheckCircle className="size-4 text-emerald-400" /> },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-muted/50">{stat.icon}</div>
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Upload + Dataset */}
          <div className="space-y-6">
            <UploadPanel onSuccess={refresh} />
            <CareerDataset />
          </div>

          {/* Right: Resume list */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base">Your Resumes</h2>
              <span className="text-xs text-muted-foreground">{resumes.length} resume{resumes.length !== 1 ? "s" : ""}</span>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <div key={i} className="h-24 rounded-2xl bg-muted/30 animate-pulse" />)}
              </div>
            ) : resumes.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-border p-16 flex flex-col items-center justify-center text-center">
                <div className="size-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                  <FileText className="size-7 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-base mb-2">No Resumes Yet</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Upload your first resume using the panel on the left. Your parsed skills, roles, and experience will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {resumes.map(r => (
                  <ResumeCard key={r.id} resume={r} onDelete={handleDelete} onRefresh={refresh} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
