export default function AppLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="bg-muted h-8 w-48 animate-pulse rounded-md" />
        <div className="bg-muted h-4 w-72 animate-pulse rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="bg-muted h-28 animate-pulse rounded-xl border"
          />
        ))}
      </div>
      <div className="bg-muted h-80 animate-pulse rounded-xl border" />
    </div>
  );
}
