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
      className="clay-card mb-6 flex items-start justify-between gap-4 border border-[#C86D51]/25 bg-[#FFF6EE] px-5 py-4 text-[#2C1A12]"
    >
      <div className="flex items-start gap-3.5">
        <div className="clay-pill-active mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center">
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
