import React from 'react';

export const Skeleton = ({ className = 'h-5 w-full' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-[#E3E7EE]/70 ${className}`}
  />
);

export const CardSkeleton = ({ className = 'h-48' }) => (
  <div className="p-6 rounded-3xl bg-white border border-[#E3E7EE] space-y-4" aria-label="Loading card">
    <Skeleton className="h-5 w-1/3" />
    <Skeleton className="h-4 w-2/3" />
    <Skeleton className={`${className} rounded-2xl`} />
  </div>
);

export const DashboardSkeleton = () => (
  <div className="space-y-6" aria-label="Loading content">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-32 rounded-2xl" />
    </div>
    <Skeleton className="h-72 rounded-2xl" />
  </div>
);

export default Skeleton;
