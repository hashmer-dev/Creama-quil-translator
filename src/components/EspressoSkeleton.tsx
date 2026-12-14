import React from "react";

interface EspressoSkeletonProps {
  label?: string;
}

export const EspressoSkeleton: React.FC<EspressoSkeletonProps> = ({
  label = "Brewing translation...",
}) => {
  return (
    <div className="flex h-full min-h-[190px] flex-col justify-between py-2" aria-live="polite">
      <div className="space-y-3.5">
        <div className="espresso-shimmer h-5 w-11/12 rounded-full" />
        <div className="espresso-shimmer h-5 w-full rounded-full" />
        <div className="espresso-shimmer h-5 w-4/5 rounded-full" />
        <div className="espresso-shimmer h-5 w-2/3 rounded-full" />
      </div>
      <div className="mt-6 flex items-center gap-2.5 text-xs font-medium text-[#6B4B39]">
        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#C86D51] animate-ping" />
        <span>{label}</span>
      </div>
    </div>
  );
};
