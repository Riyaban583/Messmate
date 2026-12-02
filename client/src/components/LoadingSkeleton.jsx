export function CardSkeleton({ rows = 2 }) {
  return (
    <div className="card space-y-3 bg-white">
      <div className="flex items-center justify-between gap-3">
        <div className="skeleton h-5 w-40" />
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="skeleton h-12 w-full" />
      ))}
    </div>
  );
}

export function KpiGridSkeleton({ count = 4 }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card space-y-2.5 bg-white">
          <div className="flex items-center justify-between">
            <div className="skeleton h-3.5 w-24" />
            <div className="skeleton h-9 w-9 rounded-xl" />
          </div>
          <div className="skeleton h-8 w-20" />
        </div>
      ))}
    </div>
  );
}
