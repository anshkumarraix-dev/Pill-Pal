'use client';

export function ResultSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      {/* Header band skeleton matching leaflet geometry */}
      <div className="bg-[var(--surface-tint)] border border-[var(--border)] rounded-[var(--r-outer)] p-6 space-y-4">
        <div className="clinic-skeleton h-4 w-44" />
        <div className="clinic-skeleton h-10 w-72 max-w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="clinic-skeleton h-12 w-full" />
          <div className="clinic-skeleton h-12 w-full" />
          <div className="clinic-skeleton h-12 w-full" />
        </div>
      </div>

      {/* At a glance skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 space-y-3">
          <div className="clinic-skeleton h-4 w-28" />
          <div className="clinic-skeleton h-5 w-full" />
          <div className="clinic-skeleton h-5 w-4/5" />
        </div>
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 space-y-3">
          <div className="clinic-skeleton h-4 w-28" />
          <div className="clinic-skeleton h-5 w-48" />
          <div className="clinic-skeleton h-14 w-full" />
        </div>
      </div>

      {/* Expandable leaflet rows skeleton */}
      {[1, 2, 3].map((row) => (
        <div
          key={row}
          className="leaflet-card p-5 flex items-center justify-between gap-4"
        >
          <div className="clinic-skeleton h-6 w-48" />
          <div className="clinic-skeleton h-6 w-16" />
        </div>
      ))}
    </div>
  );
}

export function InteractionsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 space-y-3"
    >
      <div className="clinic-skeleton h-4 w-40" />
      <div className="clinic-skeleton h-5 w-full" />
      <div className="clinic-skeleton h-5 w-3/4" />
    </div>
  );
}
