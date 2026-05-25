"use client";

import * as React from "react";
import { useState } from "react";
import { Application } from "@/types";

const initialMockApplications: Application[] = [
  { id: "1", jobId: "stripe-frontend", resumeVersionId: "v3", stage: "APPLIED", appliedDate: new Date("2026-05-20"), createdAt: new Date(), updatedAt: new Date(), notes: null },
  { id: "2", jobId: "google-swe", resumeVersionId: "v2", stage: "TAKE_HOME", appliedDate: new Date("2026-05-18"), createdAt: new Date(), updatedAt: new Date(), notes: null },
  { id: "3", jobId: "amazon-sde", resumeVersionId: "v3", stage: "PHONE_SCREEN", appliedDate: new Date("2026-05-10"), createdAt: new Date(), updatedAt: new Date(), notes: null },
];

const COLUMNS: Application['stage'][] = ["APPLIED", "PHONE_SCREEN", "TAKE_HOME", "ONSITE", "OFFER", "REJECTED"];

export default function ApplicationsKanbanPage() {
  const [applications, setApplications] = useState<Application[]>(initialMockApplications);

  const handleDragStart = (e: React.DragEvent, appId: string) => {
    e.dataTransfer.setData("appId", appId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
  };

  const handleDrop = (e: React.DragEvent, newStage: Application['stage']) => {
    const appId = e.dataTransfer.getData("appId");
    
    // Update local state instantly (Optimistic UI update)
    setApplications(prev => prev.map(app => 
      app.id === appId ? { ...app, stage: newStage, updatedAt: new Date() } : app
    ));
    
    // In a real scenario, we dispatch to our BFF Next.js route:
    // fetch('/api/applications/update', { method: 'PATCH', body: JSON.stringify({ id: appId, stage: newStage }) });
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden">
      <div className="mb-6 flex items-center justify-between shrink-0">
        <h2 className="text-2xl font-semibold">Applications Pipeline</h2>
      </div>

      <div className="flex-1 flex gap-6 overflow-x-auto pb-4 items-start">
        {COLUMNS.map(column => {
          const columnApps = applications.filter(app => app.stage === column);
          
          return (
            <div 
              key={column} 
              className="flex-shrink-0 w-80 bg-muted/30 rounded-lg p-3 flex flex-col h-full max-h-full border border-border/50"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column)}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="font-medium text-sm text-foreground">{column.replace('_', ' ')}</h3>
                <span className="text-xs font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {columnApps.length}
                </span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[150px]">
                {columnApps.map(app => (
                  <div 
                    key={app.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, app.id)}
                    className="bg-card border border-border p-3 rounded-md shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors"
                  >
                    <p className="font-medium text-sm text-foreground mb-1">{app.jobId}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mt-3">
                      <span>Resume: {app.resumeVersionId}</span>
                      <span>{app.appliedDate.toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
                
                {columnApps.length === 0 && (
                  <div className="h-16 border-2 border-dashed border-border rounded-md flex items-center justify-center text-muted-foreground text-xs opacity-50">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
