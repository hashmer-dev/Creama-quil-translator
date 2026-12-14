import React from "react";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  ExternalLink,
  History,
  Languages,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DEVELOPER_PROFILE } from "../data/developer";
import { LANGUAGE_MAP, POLISH_PRESETS } from "../data/languages";
import type { HistoryItem } from "../types/studio";

interface HistoryDrawerProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClearHistory: () => void;
  mobileView?: boolean;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  items,
  onSelect,
  onClearHistory,
  mobileView = false,
}) => {
  return (
    <section
      aria-label="Recent History"
      className={mobileView ? "flex h-full min-h-0 flex-col" : "mt-10"}
    >
      <div
        className={`clay-card p-3 sm:p-5 md:p-7 ${
          mobileView ? "flex min-h-0 flex-1 flex-col" : ""
        }`}
      >
        <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 md:mb-5">
          <div className="flex items-center gap-2.5">
            <div className="clay-pill flex h-8 w-8 items-center justify-center text-[#C86D51] md:h-10 md:w-10">
              <History className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#2C1A12] md:text-xl">
                Recent Studio History
              </h2>
              <p className="text-[11px] text-[#6B4B39] md:text-xs">
                Last 5 sessions saved locally · tap to reload
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="clay-pill inline-flex min-h-[32px] md:min-h-[38px] items-center gap-1.5 px-3 py-1 md:px-3.5 md:py-1.5 text-xs font-semibold text-[#4A2E21] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="clay-inset flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
            <Clock className="mb-2.5 h-6 w-6 text-[#9B7A64]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#4A2E21]">No saved sessions yet</p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-[#7A5B47]">
              Translate a passage or polish a draft and your 5 most recent sessions will appear here
              for one-tap reload.
            </p>
          </div>
        ) : (
          <div
            className={
              mobileView
                ? "min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5"
                : "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5"
            }
          >
            {items.map((item) => {
              const isTranslate = item.mode === "translate";
              const sourceLabel =
                item.sourceLang === "auto"
                  ? item.detectedLanguage
                    ? LANGUAGE_MAP[item.detectedLanguage].name
                    : "Auto"
                  : LANGUAGE_MAP[item.sourceLang].name;
              const targetLabel = item.targetLang ? LANGUAGE_MAP[item.targetLang].name : "";
              const presetLabel = item.preset
                ? POLISH_PRESETS.find((p) => p.id === item.preset)?.label.split(" ")[0]
                : "";

              if (mobileView) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item)}
                    className="clay-inset flex min-h-[72px] w-full items-center justify-between gap-3 p-4 text-left active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center text-[#C86D51]">
                        {isTranslate ? (
                          <Languages className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[#2C1A12]">
                            <span className="truncate">{sourceLabel}</span>
                            {isTranslate && targetLabel ? (
                              <>
                                <ArrowRight
                                  className="h-3 w-3 shrink-0 text-[#C86D51]"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{targetLabel}</span>
                              </>
                            ) : (
                              <>
                                <span aria-hidden="true" className="text-[#C86D51]">
                                  ·
                                </span>
                                <span className="truncate text-[#6B4B39]">{presetLabel}</span>
                              </>
                            )}
                          </div>
                          <span className="font-mono-tabular shrink-0 text-[11px] text-[#7A5B47]">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>

                        <p
                          dir={item.sourceLang === "ur" ? "rtl" : "ltr"}
                          className="mt-1 truncate text-xs text-[#6B4B39]"
                        >
                          {item.sourceText}
                        </p>
                        <p
                          dir={
                            item.targetLang === "ur" || item.detectedLanguage === "ur"
                              ? "rtl"
                              : "ltr"
                          }
                          className="mt-0.5 truncate text-xs font-semibold text-[#2C1A12]"
                        >
                          {item.outputText}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[#9B7A64]" aria-hidden="true" />
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item)}
                  className="clay-inset group flex flex-col justify-between p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
                >
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#C86D51]">
                        {isTranslate ? (
                          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isTranslate ? "Translator" : "Polish"}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#7A5B47]">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#2C1A12]">
                      <span className="truncate">{sourceLabel}</span>
                      {isTranslate && targetLabel ? (
                        <>
                          <ArrowRight className="h-3 w-3 shrink-0 text-[#C86D51]" aria-hidden="true" />
                          <span className="truncate">{targetLabel}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true" className="text-[#C86D51]">
                            ·
                          </span>
                          <span className="truncate text-[#6B4B39]">{presetLabel}</span>
                        </>
                      )}
                    </div>

                    <p
                      dir={item.sourceLang === "ur" ? "rtl" : "ltr"}
                      className="line-clamp-2 text-xs leading-relaxed text-[#4A2E21]"
                    >
                      {item.sourceText}
                    </p>
                  </div>

                  <div className="mt-3 border-t border-[#2C1A12]/8 pt-2">
                    <p
                      dir={item.targetLang === "ur" || item.detectedLanguage === "ur" ? "rtl" : "ltr"}
                      className="line-clamp-2 text-xs font-medium text-[#2C1A12] group-hover:text-[#B95E43]"
                    >
                      {item.outputText}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Developer Credit Strip inside History */}
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#2C1A12]/10 pt-3 text-xs text-[#6B4B39] md:mt-5">
          <span>
            Portfolio Demo by{" "}
            <strong className="font-semibold text-[#2C1A12]">{DEVELOPER_PROFILE.name}</strong> · Age{" "}
            {DEVELOPER_PROFILE.age} · {DEVELOPER_PROFILE.location}
          </span>
          <a
            href={DEVELOPER_PROFILE.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#B95E43] underline decoration-[#C86D51]/45 underline-offset-2 hover:text-[#2C1A12]"
          >
            <span>{DEVELOPER_PROFILE.portfolioDisplay}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
