import React from "react";
import { AlertTriangle, X } from "lucide-react";

interface ClayToastProps {
  message: string;
  title?: string;
  onDismiss: () => void;
}

export const ClayToast: React.FC<ClayToastProps> = ({
  message,
  title = "Unable to complete request",
  onDismiss,
}) => {
  return (
    <div
      role="alert"
      className="clay-card mb-2.5 flex shrink-0 items-start justify-between gap-3 border border-[#C86D51]/25 bg-[#FFF6EE] px-3.5 py-2.5 text-[#2C1A12] md:mb-6 md:gap-4 md:px-5 md:py-4"
    >
      <div className="flex min-w-0 items-start gap-2.5 md:gap-3.5">
        <div className="clay-pill-active mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center md:h-9 md:w-9">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#2C1A12]">{title}</p>
          <p className="text-sm leading-relaxed text-[#4A2E21]">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="clay-pill flex h-8 w-8 shrink-0 items-center justify-center text-[#4A2E21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
