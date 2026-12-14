import React, { useState } from "react";
import { Check, Copy, Eraser, Sparkles } from "lucide-react";
import { getTextStats } from "../data/languages";

interface PanelActionBarProps {
  text: string;
  onClear?: () => void;
  onLoadSample?: () => void;
  sampleLabel?: string;
  disableCopy?: boolean;
  readOnly?: boolean;
}

export const PanelActionBar: React.FC<PanelActionBarProps> = ({
  text,
  onClear,
  onLoadSample,
  sampleLabel = "Try a sample",
  disableCopy = false,
  readOnly = false,
}) => {
  const [copied, setCopied] = useState(false);
  const { chars, words } = getTextStats(text);

  const handleCopy = async () => {
    if (!text.trim() || disableCopy) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3">
      {/* Left: Character & Word Counter Pill */}
      <div className="clay-badge-crema inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-[#4A2E21]">
        <span className="font-mono-tabular">{words.toLocaleString()}</span>
        <span>{words === 1 ? "word" : "words"}</span>
        <span aria-hidden="true" className="text-[#C86D51]">
          ·
        </span>
        <span className="font-mono-tabular">{chars.toLocaleString()}</span>
        <span>{chars === 1 ? "char" : "chars"}</span>
      </div>

      {/* Right: Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {!readOnly && onLoadSample && (
          <button
            type="button"
            onClick={onLoadSample}
            className="clay-pill inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 px-3.5 py-2 md:py-1.5 text-xs font-semibold text-[#4A2E21] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
            <span>{sampleLabel}</span>
          </button>
        )}

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={!text}
            className="clay-pill inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 px-3.5 py-2 md:py-1.5 text-xs font-semibold text-[#4A2E21] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          disabled={!text.trim() || disableCopy}
          className={`${
            copied ? "clay-badge-sage" : "clay-pill"
          } inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 px-4 py-2 md:py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#4A2E21]" aria-hidden="true" />
              <span className="text-[#2C1A12]">Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
