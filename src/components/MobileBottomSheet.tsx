import React, { useEffect } from "react";
import { X } from "lucide-react";

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close selector"
        onClick={onClose}
        className="absolute inset-0 bg-[#2C1A12]/45 backdrop-blur-xs"
      />

      {/* Sheet */}
      <div className="clay-sheet relative z-10 w-full max-w-lg px-5 pt-3">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#4A2E21]/20"
        />

        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#2C1A12]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6B4B39]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="clay-pill flex h-11 w-11 shrink-0 items-center justify-center text-[#4A2E21]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-2 overflow-y-auto pb-2 pr-0.5">{children}</div>
      </div>
    </div>
  );
};
