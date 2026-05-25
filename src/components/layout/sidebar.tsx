"use client";

import Link from "next/link";
import { Home, Briefcase, Users, FileText, Building } from "lucide-react";

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-border bg-muted/30 h-full flex flex-col hidden md:flex">
      <div className="h-12 px-4 border-b border-border font-semibold flex items-center gap-2 shrink-0">
        <div className="size-6 bg-primary rounded-md" />
        Career Ops
      </div>
      
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground mb-2">OVERVIEW</p>
          <Link href="/" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-foreground">
            <Home className="size-4" />
            Dashboard
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground mb-2">PIPELINE</p>
          <Link href="/jobs" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
            <Briefcase className="size-4" />
            India Jobs
          </Link>
          <Link href="/jobs/intl" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
            <Briefcase className="size-4" />
            Intl Jobs
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground mb-2">NETWORK</p>
          <Link href="/companies" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
            <Building className="size-4" />
            Companies
          </Link>
          <Link href="/network" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
            <Users className="size-4" />
            Outreach
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground mb-2">ASSETS</p>
          <Link href="/resumes" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
            <FileText className="size-4" />
            Resumes
          </Link>
        </div>
      </div>
    </aside>
  );
}
