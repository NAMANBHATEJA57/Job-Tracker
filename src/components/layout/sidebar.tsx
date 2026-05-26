"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Briefcase, Users, FileText, Building, Radar } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    group: "SOURCING",
    links: [
      { href: "/scraper", label: "Sourcing Engine", icon: Radar },
    ],
  },
  {
    group: "ASSETS",
    links: [
      { href: "/resumes", label: "Resumes", icon: FileText },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r border-border bg-muted/30 h-full flex flex-col hidden md:flex">
      <div className="h-12 px-4 border-b border-border font-semibold flex items-center gap-2 shrink-0">
        <div className="size-6 bg-primary rounded-md" />
        Career Ops
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {navItems.map(({ group, links }) => (
          <div key={group} className="space-y-1">
            <p className="px-2 text-xs font-medium text-muted-foreground mb-2">{group}</p>
            {links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 px-2 py-1.5 text-sm rounded-md transition-colors",
                    active
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
}
