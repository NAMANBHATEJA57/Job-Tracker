export default function ResumesPage() {
  return (
    <div className="p-6 h-full overflow-y-auto">
      <h1 className="text-2xl font-semibold mb-4">Resume Assets</h1>
      <p className="text-muted-foreground max-w-2xl">
        Manage your resume iterations, Google Drive links, and track callback performance metrics by version.
      </p>
      
      <div className="mt-8 border-2 border-border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <div className="size-12 rounded-full bg-muted flex items-center justify-center mb-4 text-xl">📄</div>
        <h3 className="font-semibold text-lg mb-2">No Active Resumes</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          Link your Google Drive documents in your Notion Resumes Database to view your assets here.
        </p>
      </div>
    </div>
  );
}
