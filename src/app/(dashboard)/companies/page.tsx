export default function CompaniesPage() {
  return (
    <div className="p-6 h-full overflow-y-auto">
      <h1 className="text-2xl font-semibold mb-4">Companies Intelligence</h1>
      <p className="text-muted-foreground max-w-2xl">
        This view aggregates all jobs and outreach tracked against specific companies. 
        It serves as your central repository for employer research and tiered prioritization.
      </p>
      
      <div className="mt-8 border-2 border-border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <div className="size-12 rounded-full bg-muted flex items-center justify-center mb-4 text-xl">🏢</div>
        <h3 className="font-semibold text-lg mb-2">No Companies Synced</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          To populate this dashboard, add your NOTION_API_KEY to your environment variables and trigger a sync.
        </p>
      </div>
    </div>
  );
}
