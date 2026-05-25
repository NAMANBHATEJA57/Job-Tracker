export default function NetworkPage() {
  return (
    <div className="p-6 h-full overflow-y-auto">
      <h1 className="text-2xl font-semibold mb-4">Outreach & Network</h1>
      <p className="text-muted-foreground max-w-2xl">
        Track your cold emails, LinkedIn messages, and follow-ups with recruiters and hiring managers.
      </p>
      
      <div className="mt-8 border-2 border-border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <div className="size-12 rounded-full bg-muted flex items-center justify-center mb-4 text-xl">🤝</div>
        <h3 className="font-semibold text-lg mb-2">Network Database Empty</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          To track relationships, ensure your Recruiter and Outreach Notion databases are correctly linked in your repository schema.
        </p>
      </div>
    </div>
  );
}
