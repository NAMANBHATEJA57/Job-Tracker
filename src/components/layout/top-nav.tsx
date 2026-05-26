"use client";

import { Search, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function TopNav() {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <header className="h-12 border-b border-border bg-background flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-2 text-sm text-muted-foreground capitalize">
        <span>Workspace</span>
        <span>/</span>
        <span className="text-foreground font-medium">{pathname.split('/').pop() || 'Dashboard'}</span>
      </div>

      <div className="max-w-md w-full mx-4">
        <button 
          suppressHydrationWarning
          className="w-full flex items-center gap-2 bg-muted/50 border border-border rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted transition-colors"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Search or jump to...</span>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-medium bg-background border rounded">Cmd+K</kbd>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button 
          suppressHydrationWarning
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="size-8 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground"
        >
          {mounted && theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </div>
    </header>
  );
}
