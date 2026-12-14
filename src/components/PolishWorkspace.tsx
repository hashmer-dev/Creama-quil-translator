import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eraser,
  Feather,
  Globe,
  Loader2,
  Sparkles,
} from "lucide-react";
import { DEVELOPER_PROFILE } from "../data/developer";
import { getTextStats, isRtlScript, LANGUAGE_MAP, LANGUAGES, POLISH_PRESETS } from "../data/languages";
import type {
  HistoryItem,
  PolishApiResponse,
  PolishPreset,
  SupportedLangCode,
} from "../types/studio";
import { ClayToast } from "./ClayToast";
import { EspressoSkeleton } from "./EspressoSkeleton";
import { MobileBottomSheet } from "./MobileBottomSheet";
import { PanelActionBar } from "./PanelActionBar";

interface PolishWorkspaceProps {
  onSaveHistory: (item: Omit<HistoryItem, "id" | "createdAt">) => void;
  restoredItem: HistoryItem | null;
  onClearRestored: () => void;
}

export const PolishWorkspace: React.FC<PolishWorkspaceProps> = ({
  onSaveHistory,
  restoredItem,
  onClearRestored,
}) => {
  const [language, setLanguage] = useState<SupportedLangCode | "auto">("auto");
  const [preset, setPreset] = useState<PolishPreset>("flow");
  const [draftText, setDraftText] = useState<string>("");
  const [result, setResult] = useState<PolishApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [changesSheetOpen, setChangesSheetOpen] = useState(false);
  const [mobileCopied, setMobileCopied] = useState(false);

  useEffect(() => {
    if (restoredItem && restoredItem.mode === "polish") {
      setLanguage(restoredItem.sourceLang);
      if (restoredItem.preset) {
        setPreset(restoredItem.preset);
      }
      setDraftText(restoredItem.sourceText);
      setResult({
        polishedText: restoredItem.outputText,
        detectedLanguage: restoredItem.detectedLanguage ?? null,
        changes: restoredItem.changes ?? [],
      });
      setErrorMsg(null);
      onClearRestored();
    }
  }, [restoredItem, onClearRestored]);

  const inputIsRtl = language === "ur" || (language === "auto" && isRtlScript(draftText));
  const outputLangCode = result?.detectedLanguage ?? (language === "auto" ? null : language);
  const outputIsRtl =
    outputLangCode === "ur" || (result?.polishedText ? isRtlScript(result.polishedText) : inputIsRtl);

  const selectedLangMeta = language === "auto" ? null : LANGUAGE_MAP[language];
  const draftStats = getTextStats(draftText);

  const handleLoadSample = () => {
    const targetCode: SupportedLangCode = language === "auto" ? "en" : language;
    setDraftText(LANGUAGE_MAP[targetCode].samplePolish);
    setErrorMsg(null);
  };

  const handleMobileCopy = async () => {
    const text = result?.polishedText;
    if (!text?.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setMobileCopied(true);
      window.setTimeout(() => setMobileCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePolish = async () => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      setErrorMsg("Please paste or load a rough draft to polish.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          language,
          preset,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (PolishApiResponse & { error?: string })
        | null;

      if (!response.ok || !data?.polishedText) {
        throw new Error(data?.error || `Polishing failed with status ${response.status}.`);
      }

      const polishData: PolishApiResponse = {
        polishedText: data.polishedText,
        detectedLanguage: data.detectedLanguage ?? null,
        changes: Array.isArray(data.changes) ? data.changes : [],
      };

      setResult(polishData);
      onSaveHistory({
        mode: "polish",
        sourceText: trimmed,
        outputText: polishData.polishedText,
        sourceLang: language,
        preset,
        changes: polishData.changes,
        detectedLanguage: polishData.detectedLanguage,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach the polish service. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handlePolish();
    }
  };

  const mobilePresetShortLabel = (id: PolishPreset) =>
    id === "grammar" ? "Grammar" : id === "flow" ? "Flow" : "Exec";

  return (
    <div className="flex h-full min-h-0 flex-col md:block md:h-auto">
      {errorMsg && <ClayToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      {/* Mobile Single-Row Compact Polish Controls (< md) */}
      <div className="clay-card-latte mb-1.5 shrink-0 p-1.5 md:hidden">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLangSheetOpen(true)}
            className="clay-pill flex min-h-[32px] shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#2C1A12]"
          >
            <Globe className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
            <span>{selectedLangMeta ? selectedLangMeta.name : "Auto"}</span>
            <ChevronDown className="h-3 w-3 text-[#6B4B39]" aria-hidden="true" />
          </button>

          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1" role="group" aria-label="Polish presets">
            {POLISH_PRESETS.map((item) => {
              const active = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`${
                    active ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                  } min-h-[32px] px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap`}
                >
                  {mobilePresetShortLabel(item.id)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Polish Preset Chips & Language Selector (>= md) */}
      <div className="clay-card-latte mb-6 hidden space-y-5 p-5 sm:p-6 md:block">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="text-xs font-semibold tracking-wide text-[#6B4B39]">
              Editorial Polish Preset
            </span>
            <p className="mt-0.5 text-sm font-medium text-[#2C1A12]">
              {POLISH_PRESETS.find((p) => p.id === preset)?.caption}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Polish presets">
            {POLISH_PRESETS.map((item) => {
              const active = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`${
                    active ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                  } min-h-[40px] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#2C1A12]/8 pt-4">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Draft language">
            <span className="mr-1 text-xs font-semibold text-[#6B4B39]">Draft Language:</span>
            <button
              type="button"
              role="radio"
              aria-checked={language === "auto"}
              onClick={() => setLanguage("auto")}
              className={`${
                language === "auto" ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
              } min-h-[36px] px-3.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
            >
              Auto-Detect
            </button>
            {LANGUAGES.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setLanguage(lang.code)}
                  className={`${
                    isSelected ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                  } min-h-[36px] px-3.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
                >
                  {lang.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Adaptive Split: 50/50 vertical on mobile, side-by-side on desktop */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-1.5 md:grid-cols-2 md:grid-rows-none md:items-stretch md:gap-6">
        {/* Rough Draft Panel */}
        <div className="clay-card flex min-h-0 min-w-0 flex-col justify-between p-2 sm:p-4 md:p-7">
          <div className="flex min-h-0 flex-1 flex-col md:block md:flex-none">
            {/* Mobile Compact Header */}
            <div className="mb-1 flex shrink-0 items-center justify-between gap-2 md:hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-semibold text-[#2C1A12]">
                  Rough Draft
                </span>
                {inputIsRtl && (
                  <span className="clay-badge-crema px-1.5 py-0.5 text-[9px] font-semibold text-[#C86D51]">
                    RTL
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="clay-pill inline-flex min-h-[26px] items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-[#4A2E21]"
                >
                  <Sparkles className="h-2.5 w-2.5 text-[#C86D51]" aria-hidden="true" />
                  <span>Sample</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText("");
                    setResult(null);
                    setErrorMsg(null);
                  }}
                  disabled={!draftText}
                  className="clay-pill inline-flex min-h-[26px] items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-[#4A2E21] disabled:opacity-45"
                >
                  <Eraser className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Desktop Header */}
            <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
              <div>
                <span className="text-xs font-semibold text-[#6B4B39]">Unedited Input</span>
                <h2 className="font-display text-xl font-semibold text-[#2C1A12]">
                  Rough Draft
                  {selectedLangMeta && (
                    <span className="font-normal text-[#7A5B47]"> · {selectedLangMeta.name}</span>
                  )}
                </h2>
              </div>

              {inputIsRtl && (
                <span className="clay-badge-crema px-3 py-1 text-[11px] font-semibold text-[#C86D51]">
                  RTL Active
                </span>
              )}
            </div>

            <div className="clay-textarea-well flex min-h-0 flex-1 flex-col p-2 md:block md:flex-none md:p-4">
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={handleKeyDown}
                dir={inputIsRtl ? "rtl" : "ltr"}
                placeholder={
                  selectedLangMeta
                    ? `Paste rough ${selectedLangMeta.name} text here...`
                    : "Paste rough, unedited text here..."
                }
                aria-label="Rough draft text to polish"
                className={`min-h-0 flex-1 w-full resize-none bg-transparent text-sm leading-snug text-[#2C1A12] placeholder-[#9B7A64] focus:outline-none md:min-h-[200px] md:resize-y md:text-base md:leading-relaxed ${
                  inputIsRtl ? "font-urdu text-right" : "text-left"
                }`}
              />
            </div>
          </div>

          {/* Mobile Compact Footer */}
          <div className="mt-1.5 flex shrink-0 items-center justify-between gap-2 md:hidden">
            <span className="font-mono-tabular text-[10px] font-medium text-[#6B4B39]">
              {draftStats.words}w · {draftStats.chars}c
            </span>
            <button
              type="button"
              onClick={handlePolish}
              disabled={isLoading || !draftText.trim()}
              className="clay-btn-espresso inline-flex min-h-[32px] items-center justify-center gap-1.5 rounded-[14px] px-3.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  <span>Polishing...</span>
                </>
              ) : (
                <>
                  <Feather className="h-3 w-3 text-[#D99B52]" aria-hidden="true" />
                  <span>Polish Text</span>
                </>
              )}
            </button>
          </div>

          {/* Desktop Action Bar & CTA */}
          <div className="hidden md:block">
            <PanelActionBar
              text={draftText}
              onClear={() => {
                setDraftText("");
                setResult(null);
                setErrorMsg(null);
              }}
              onLoadSample={handleLoadSample}
              sampleLabel={
                selectedLangMeta ? `Try ${selectedLangMeta.name}` : "Try a rough draft"
              }
            />

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#7A5B47]">
                Ctrl / ⌘ + Enter to polish · Built by{" "}
                <a
                  href={DEVELOPER_PROFILE.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#B95E43] underline decoration-[#C86D51]/40 underline-offset-2 hover:text-[#2C1A12]"
                >
                  {DEVELOPER_PROFILE.name}
                </a>
              </span>

              <button
                type="button"
                onClick={handlePolish}
                disabled={isLoading || !draftText.trim()}
                className="clay-btn-espresso inline-flex min-h-[44px] items-center justify-center gap-2.5 px-6 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Polishing...</span>
                  </>
                ) : (
                  <>
                    <Feather className="h-4 w-4 text-[#D99B52]" aria-hidden="true" />
                    <span>Polish Text</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Polished Output + What Changed Summary */}
        <div className="clay-card flex min-h-0 min-w-0 flex-col justify-between p-2 sm:p-4 md:p-7">
          <div className="flex min-h-0 flex-1 flex-col md:block md:flex-none">
            {/* Mobile Compact Header */}
            <div className="mb-1 flex shrink-0 items-center justify-between gap-2 md:hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-semibold text-[#2C1A12]">
                  Polished
                  {outputLangCode ? ` · ${LANGUAGE_MAP[outputLangCode].name}` : ""}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {result && result.changes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChangesSheetOpen(true)}
                    className="clay-pill inline-flex min-h-[26px] items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-[#6B7D5C]"
                  >
                    <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Edits ({result.changes.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleMobileCopy}
                  disabled={!result?.polishedText}
                  className={`${
                    mobileCopied ? "clay-badge-sage" : "clay-pill text-[#2C1A12]"
                  } inline-flex min-h-[26px] items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold disabled:opacity-45`}
                >
                  {mobileCopied ? (
                    <>
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Desktop Header */}
            <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
              <div>
                <span className="text-xs font-semibold text-[#6B4B39]">Editorial Output</span>
                <h2 className="font-display text-xl font-semibold text-[#2C1A12]">
                  Polished Edition
                  {outputLangCode && (
                    <span className="font-normal text-[#7A5B47]">
                      {" "}
                      · {LANGUAGE_MAP[outputLangCode].name}
                    </span>
                  )}
                </h2>
              </div>

              {outputIsRtl && (
                <span className="clay-badge-crema px-3 py-1 text-[11px] font-semibold text-[#C86D51]">
                  RTL Active
                </span>
              )}
            </div>

            <div className="clay-inset min-h-0 flex-1 overflow-y-auto p-2.5 md:min-h-[232px] md:flex-none md:overflow-visible md:p-5">
              {isLoading ? (
                <EspressoSkeleton
                  label={
                    draftText.length > 1100
                      ? "Polishing complete passage..."
                      : "Refining grammar, rhythm, and clarity..."
                  }
                />
              ) : result?.polishedText ? (
                <div
                  dir={outputIsRtl ? "rtl" : "ltr"}
                  className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-snug text-[#2C1A12] md:text-base md:leading-relaxed ${
                    outputIsRtl ? "font-urdu text-right" : "text-left"
                  }`}
                >
                  {result.polishedText}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-center md:min-h-[188px]">
                  <Sparkles className="mb-1 h-4 w-4 text-[#C86D51] md:mb-2 md:h-6 md:w-6" aria-hidden="true" />
                  <p className="font-display text-xs font-medium text-[#6B4B39] md:text-base">
                    Clean Copy Awaits
                  </p>
                  <p className="mt-0.5 max-w-xs text-[10px] leading-snug text-[#8C6A55] md:mt-1 md:text-xs md:leading-relaxed">
                    Choose a preset, paste rough text above, and tap Polish Text.
                  </p>
                  <p className="mt-1.5 text-[10px] font-medium text-[#7A5B47] md:mt-2.5 md:text-[11px]">
                    By {DEVELOPER_PROFILE.name} ({DEVELOPER_PROFILE.age}, Lahore) ·{" "}
                    <a
                      href={DEVELOPER_PROFILE.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#B95E43] underline decoration-[#C86D51]/40 underline-offset-2"
                    >
                      {DEVELOPER_PROFILE.portfolioDisplay}
                    </a>
                  </p>
                </div>
              )}
            </div>

            {/* Desktop What Changed Summary */}
            {!isLoading && result && result.changes.length > 0 && (
              <div className="clay-card-latte mt-4 hidden rounded-[22px] p-4 md:block">
                <div className="mb-2.5 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#6B7D5C]" aria-hidden="true" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4A2E21]">
                    What Changed
                  </h3>
                </div>
                <ul className="space-y-1.5">
                  {result.changes.map((change, index) => (
                    <li
                      key={`${index}-${change.slice(0, 16)}`}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#2C1A12]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C86D51]"
                      />
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="hidden md:block">
            <PanelActionBar
              text={result?.polishedText ?? ""}
              onClear={result ? () => setResult(null) : undefined}
              readOnly
            />
          </div>
        </div>
      </div>

      {/* Mobile Draft Language Bottom Sheet */}
      <MobileBottomSheet
        open={langSheetOpen}
        title="Draft Language"
        subtitle="Auto-detect or pick your draft's script"
        onClose={() => setLangSheetOpen(false)}
      >
        <button
          type="button"
          onClick={() => {
            setLanguage("auto");
            setLangSheetOpen(false);
          }}
          className={`${
            language === "auto" ? "clay-pill-active" : "clay-pill text-[#2C1A12]"
          } flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
        >
          <div>
            <span className="block text-sm font-bold">Auto-Detect</span>
            <span className="block text-xs opacity-80">Identify from any of the 7 scripts</span>
          </div>
          {language === "auto" && <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
        </button>

        {LANGUAGES.map((lang) => {
          const isSelected = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setLanguage(lang.code);
                setLangSheetOpen(false);
              }}
              className={`${
                isSelected ? "clay-pill-active" : "clay-pill text-[#2C1A12]"
              } flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">{lang.name}</span>
                <span className={`text-sm opacity-80 ${lang.code === "ur" ? "font-sans" : ""}`}>
                  {lang.nativeName}
                </span>
              </div>
              {isSelected && <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </MobileBottomSheet>

      {/* Mobile What Changed Bottom Sheet */}
      <MobileBottomSheet
        open={changesSheetOpen}
        title="What Changed"
        subtitle="Editorial improvements applied to your draft"
        onClose={() => setChangesSheetOpen(false)}
      >
        <ul className="space-y-2.5">
          {(result?.changes ?? []).map((change, index) => (
            <li
              key={`${index}-${change.slice(0, 16)}`}
              className="clay-inset flex items-start gap-2.5 rounded-2xl p-3.5 text-sm leading-relaxed text-[#2C1A12]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7D5C]" aria-hidden="true" />
              <span>{change}</span>
            </li>
          ))}
        </ul>
      </MobileBottomSheet>
    </div>
  );
};
