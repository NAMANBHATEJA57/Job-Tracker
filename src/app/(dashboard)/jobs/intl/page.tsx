"use client";

import { useState } from "react";
import { DataTable } from "@/components/data-grid/data-table";
import { JobWithRelations } from "@/types";
import { ColumnDef } from "@tanstack/react-table";
import { useQuery } from "@tanstack/react-query";

const columns: ColumnDef<JobWithRelations>[] = [
  { accessorKey: "title", header: "Job Title" },
  { accessorKey: "company.name", header: "Company" },
  { accessorKey: "location", header: "Location (Intl)" },
  { accessorKey: "status", header: "Status" },
  { 
    id: "pay", 
    header: "Pay (USD/EUR/GBP)",
    cell: ({ row }) => {
      const min = row.original.salaryMin;
      const max = row.original.salaryMax;
      const curr = row.original.currency || '$';
      if (!min && !max) return "Not specified";
      if (min && !max) return `${curr}${min}+`;
      return `${curr}${min} - ${curr}${max}`;
    }
  },
];

export default function IntlJobsPage() {
  const [selectedJob, setSelectedJob] = useState<JobWithRelations | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => fetch('/api/jobs').then(res => res.json())
  });

  const jobs = data?.jobs || [];
  const intlJobs = jobs.filter((j: JobWithRelations) => j.location.toLowerCase().includes('us') || j.location.toLowerCase().includes('uk') || j.location.toLowerCase().includes('remote'));

  const triggerScrape = () => {
    const url = prompt("Enter Job URL to Scrape (LinkedIn, Greenhouse, etc):");
    if (url) {
      fetch('/api/jobs/scrape', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }) 
      }).then(() => {
        alert("Scraping job queued in background!");
        refetch();
      });
    }
  };

  return (
    <div className="h-full flex overflow-hidden">
      <div className={`flex-1 h-full overflow-y-auto p-4 border-r border-border transition-all ${selectedJob ? 'w-3/5' : 'w-full'}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">International Jobs Pipeline</h2>
          <button onClick={triggerScrape} className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm font-medium hover:bg-primary/90">
            Scrape URL
          </button>
        </div>
        
        {isLoading ? (
          <p className="text-sm text-muted-foreground mt-8 text-center">Loading jobs from Postgres...</p>
        ) : (
          <DataTable 
            columns={columns} 
            data={intlJobs} 
            onRowClick={(job) => setSelectedJob(job as JobWithRelations)}
          />
        )}
      </div>

      {selectedJob && (
        <div className="w-2/5 h-full bg-muted/20 overflow-y-auto border-l border-border animate-in slide-in-from-right-8 fade-in duration-200">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">{selectedJob.company?.name || 'Unknown Company'}</h3>
              <button 
                onClick={() => setSelectedJob(null)}
                className="text-muted-foreground hover:text-foreground text-sm"
              >
                Close (Esc)
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Role</p>
                <p className="font-medium text-lg">{selectedJob.title}</p>
              </div>
              
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Location / Visa Req</p>
                <p>{selectedJob.location}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</p>
                <span className="inline-block mt-1 px-2.5 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full">
                  {selectedJob.status}
                </span>
              </div>
              
              <div className="pt-4 mt-4 border-t border-border">
                <h4 className="text-sm font-semibold mb-3">Job Sources ({selectedJob.sources?.length || 0})</h4>
                <div className="space-y-2">
                  {selectedJob.sources?.map((source) => (
                    <a 
                      key={source.id}
                      href={source.originalUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full block text-center bg-foreground text-background py-2 rounded-md text-sm font-medium hover:bg-foreground/90 transition-colors"
                    >
                      View on {source.platform}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
