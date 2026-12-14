import React, { useEffect, useState } from "react";
import { Check, Code2, Copy, ExternalLink, MapPin, Sparkles, User, X } from "lucide-react";
import { DEVELOPER_PROFILE } from "../data/developer";

interface DeveloperModalProps {
  open: boolean;
  onClose: () => void;
}

export const DeveloperModal: React.FC<DeveloperModalProps> = ({ open, onClose }) => {
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_PROFILE.portfolioUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Developer credits for ${DEVELOPER_PROFILE.name}`}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close developer credits"
        onClick={onClose}
        className="absolute inset-0 bg-[#2C1A12]/50 backdrop-blur-xs"
      />

      {/* Responsive Claymorphic Sheet (mobile) / Centered Dialog (desktop) */}
      <div className="clay-sheet relative z-10 w-full max-w-lg px-5 pt-3 md:rounded-[32px] md:p-7 md:shadow-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#4A2E21]/20 md:hidden"
        />

        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="clay-btn-caramel flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-[#2C1A12]">
              {DEVELOPER_PROFILE.initials}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#C86D51]">
                {DEVELOPER_PROFILE.projectLabel}
              </p>
              <h2 className="font-display text-xl font-bold text-[#2C1A12] md:text-2xl">
                {DEVELOPER_PROFILE.name}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B4B39]">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
                  <span>Age {DEVELOPER_PROFILE.age}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
                  <span>{DEVELOPER_PROFILE.location}</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center text-[#4A2E21]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto pb-2 pr-0.5">
          <div className="clay-inset p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#4A2E21]">
              <Sparkles className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
              <span>{DEVELOPER_PROFILE.role}</span>
            </div>
            <p className="text-sm leading-relaxed text-[#4A2E21]">{DEVELOPER_PROFILE.bio}</p>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#6B4B39]">
              <Code2 className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
              <span>Architecture &amp; Craft</span>
            </div>
            <p className="text-xs leading-relaxed text-[#4A2E21]">
              {DEVELOPER_PROFILE.stack.join(" · ")}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <a
              href={DEVELOPER_PROFILE.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="clay-btn-espresso inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              <span>Visit Portfolio</span>
              <span className="text-xs font-normal text-[#D99B52]">
                ({DEVELOPER_PROFILE.portfolioDisplay})
              </span>
              <ExternalLink className="h-4 w-4 shrink-0 text-[#D99B52]" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="clay-pill inline-flex min-h-[46px] items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#2C1A12] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#6B7D5C]" aria-hidden="true" />
                  <span className="text-[#6B7D5C]">Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
