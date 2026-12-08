export default function SkeletonLoader({ rows = 5, cols = 4 }) {
  return (
    <div className="animate-pulse">
      <div className="h-10 bg-gray-100 rounded mb-4" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-3">
            {Array.from({ length: cols }).map((_, j) => (
              <div
                key={j}
                className="h-10 bg-gray-100 rounded flex-1"
                style={{ flex: j === 0 ? '0 0 120px' : 1 }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse card p-5 space-y-3">
      <div className="h-4 bg-gray-100 rounded w-1/3" />
      <div className="h-8 bg-gray-100 rounded w-1/2" />
      <div className="h-3 bg-gray-100 rounded w-2/3" />
    </div>
  );
}
