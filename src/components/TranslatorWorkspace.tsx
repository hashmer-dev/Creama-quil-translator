import React, { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Eraser,
  Loader2,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import { DEVELOPER_PROFILE } from "../data/developer";
import { getTextStats, LANGUAGE_MAP, LANGUAGES, TONE_OPTIONS } from "../data/languages";
import type {
  HistoryItem,
  SupportedLangCode,
  TranslateApiResponse,
  TranslationTone,
} from "../types/studio";
import { ClayToast } from "./ClayToast";
import { EspressoSkeleton } from "./EspressoSkeleton";
import { MobileBottomSheet } from "./MobileBottomSheet";
import { PanelActionBar } from "./PanelActionBar";

interface TranslatorWorkspaceProps {
  onSaveHistory: (item: Omit<HistoryItem, "id" | "createdAt">) => void;
  restoredItem: HistoryItem | null;
  onClearRestored: () => void;
}

export const TranslatorWorkspace: React.FC<TranslatorWorkspaceProps> = ({
  onSaveHistory,
  restoredItem,
  onClearRestored,
}) => {
  const [sourceLang, setSourceLang] = useState<SupportedLangCode>("en");
  const [targetLang, setTargetLang] = useState<SupportedLangCode>("ur");
  const [tone, setTone] = useState<TranslationTone>("natural");
  const [sourceText, setSourceText] = useState<string>("");
  const [output, setOutput] = useState<TranslateApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sheetTarget, setSheetTarget] = useState<"source" | "target" | "tone" | null>(null);
  const [mobileCopied, setMobileCopied] = useState(false);

  useEffect(() => {
    if (restoredItem && restoredItem.mode === "translate") {
      if (restoredItem.sourceLang !== "auto") {
        setSourceLang(restoredItem.sourceLang);
      }
      if (restoredItem.targetLang) {
        setTargetLang(restoredItem.targetLang);
      }
      if (restoredItem.tone) {
        setTone(restoredItem.tone);
      }
      setSourceText(restoredItem.sourceText);
      setOutput({
        translatedText: restoredItem.outputText,
        transliteration: restoredItem.transliteration ?? null,
        linguisticNote: restoredItem.linguisticNote ?? null,
      });
      setErrorMsg(null);
      onClearRestored();
    }
  }, [restoredItem, onClearRestored]);

  const sourceMeta = LANGUAGE_MAP[sourceLang];
  const targetMeta = LANGUAGE_MAP[targetLang];
  const sourceStats = getTextStats(sourceText);

  const handleSwapLanguages = () => {
    const prevSource = sourceLang;
    const prevTarget = targetLang;
    setSourceLang(prevTarget);
    setTargetLang(prevSource);

    if (output?.translatedText) {
      const prevInput = sourceText;
      setSourceText(output.translatedText);
      setOutput(
        prevInput.trim()
          ? {
              translatedText: prevInput,
              transliteration: null,
              linguisticNote: null,
            }
          : null
      );
    }
    setErrorMsg(null);
  };

  const handleSelectSource = (code: SupportedLangCode) => {
    if (code === targetLang) {
      setTargetLang(sourceLang);
    }
    setSourceLang(code);
    setErrorMsg(null);
  };

  const handleSelectTarget = (code: SupportedLangCode) => {
    if (code === sourceLang) {
      setSourceLang(targetLang);
    }
    setTargetLang(code);
    setErrorMsg(null);
  };

  const handleLoadSample = () => {
    setSourceText(sourceMeta.sampleTranslate);
    setErrorMsg(null);
  };

  const handleClearSource = () => {
    setSourceText("");
    setOutput(null);
    setErrorMsg(null);
  };

  const handleMobileCopy = async () => {
    const text = output?.translatedText;
    if (!text?.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setMobileCopied(true);
      window.setTimeout(() => setMobileCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleTranslate = async () => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setErrorMsg("Please enter or load a sample passage before translating.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          sourceLang,
          targetLang,
          tone,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (TranslateApiResponse & { error?: string })
        | null;

      if (!response.ok || !data?.translatedText) {
        throw new Error(data?.error || `Translation failed with status ${response.status}.`);
      }

      const result: TranslateApiResponse = {
        translatedText: data.translatedText,
        transliteration: data.transliteration ?? null,
        linguisticNote: data.linguisticNote ?? null,
      };

      setOutput(result);
      onSaveHistory({
        mode: "translate",
        sourceText: trimmed,
        outputText: result.translatedText,
        sourceLang,
        targetLang,
        tone,
        transliteration: result.transliteration,
        linguisticNote: result.linguisticNote,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach the translation service. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleTranslate();
    }
  };

  const activeSheetCode = sheetTarget === "source" ? sourceLang : targetLang;
  const activeToneLabel = TONE_OPTIONS.find((t) => t.id === tone)?.label.split(" ")[0] ?? "Natural";

  return (
    <div className="flex h-full min-h-0 flex-col md:block md:h-auto">
      {errorMsg && <ClayToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      {/* Mobile Single-Row Compact Language & Tone Bar (< md) */}
      <div className="clay-card-latte mb-1.5 shrink-0 p-1.5 md:hidden">
        <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSheetTarget("source")}
            aria-label={`Source language: ${sourceMeta.name}. Tap to change`}
            className="clay-pill flex min-h-[34px] min-w-0 items-center justify-between gap-1 px-2.5 py-1 text-left"
          >
            <span className="truncate text-[11px] font-bold text-[#2C1A12]">{sourceMeta.name}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-[#C86D51]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleSwapLanguages}
            aria-label="Swap languages and text"
            className="clay-btn-caramel flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#2C1A12]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSheetTarget("target")}
            aria-label={`Target language: ${targetMeta.name}. Tap to change`}
            className="clay-pill flex min-h-[34px] min-w-0 items-center justify-between gap-1 px-2.5 py-1 text-left"
          >
            <span className="truncate text-[11px] font-bold text-[#2C1A12]">{targetMeta.name}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-[#C86D51]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSheetTarget("tone")}
            aria-label={`Tone: ${activeToneLabel}. Tap to change`}
            className="clay-pill-active flex min-h-[34px] shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
          >
            <span>{activeToneLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-90" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Tone / Register Selector Bar (>= md) */}
      <div className="clay-card-latte mb-6 hidden flex-col gap-4 p-5 md:flex lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-[#6B4B39]">
            Register &amp; Voice
          </span>
          <p className="mt-0.5 text-sm font-medium text-[#2C1A12]">
            {TONE_OPTIONS.find((t) => t.id === tone)?.caption}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Translation tone">
          {TONE_OPTIONS.map((option) => {
            const active = tone === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTone(option.id)}
                className={`${
                  active ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                } min-h-[40px] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Adaptive Dual-Pane Clay Workspace: 50/50 vertical split on mobile, side-by-side on desktop */}
      <div className="relative grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-1.5 md:grid-cols-2 md:grid-rows-none md:items-stretch md:gap-6">
        {/* Source Language Panel */}
        <div className="clay-card flex min-h-0 min-w-0 flex-col justify-between p-2 sm:p-4 md:p-7">
          <div className="flex min-h-0 flex-1 flex-col md:block md:flex-none">
            {/* Mobile Compact Header */}
            <div className="mb-1 flex shrink-0 items-center justify-between gap-2 md:hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-semibold text-[#2C1A12]">
                  From · {sourceMeta.name}
                </span>
                {sourceMeta.dir === "rtl" && (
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
                  onClick={handleClearSource}
                  disabled={!sourceText}
                  aria-label="Clear source text"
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
                <span className="text-xs font-semibold text-[#6B4B39]">From Language</span>
                <h2 className="font-display text-xl font-semibold text-[#2C1A12]">
                  {sourceMeta.name}{" "}
                  <span className="font-normal text-[#7A5B47]">· {sourceMeta.nativeName}</span>
                </h2>
              </div>

              {sourceMeta.dir === "rtl" && (
                <span className="clay-badge-crema px-3 py-1 text-[11px] font-semibold text-[#C86D51]">
                  RTL Active
                </span>
              )}
            </div>

            {/* Desktop 7-Language Quick-Select Clay Pill Bar */}
            <div
              className="mb-4 hidden flex-wrap gap-2 md:flex"
              role="radiogroup"
              aria-label="Source language"
            >
              {LANGUAGES.map((lang) => {
                const isSelected = lang.code === sourceLang;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectSource(lang.code)}
                    className={`${
                      isSelected ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                    } min-h-[38px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
                  >
                    <span>{lang.name}</span>
                    <span className={`ml-1.5 opacity-80 ${lang.code === "ur" ? "font-sans" : ""}`}>
                      {lang.nativeName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Textarea Well */}
            <div className="clay-textarea-well flex min-h-0 flex-1 flex-col p-2 md:block md:flex-none md:p-4">
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onKeyDown={handleKeyDown}
                dir={sourceMeta.dir}
                lang={sourceMeta.code}
                placeholder={sourceMeta.placeholder}
                aria-label={`Source text in ${sourceMeta.name}`}
                className={`min-h-0 flex-1 w-full resize-none bg-transparent text-sm leading-snug text-[#2C1A12] placeholder-[#9B7A64] focus:outline-none md:min-h-[200px] md:resize-y md:text-base md:leading-relaxed ${
                  sourceMeta.dir === "rtl" ? "text-right" : "text-left"
                } ${sourceMeta.fontClass}`}
              />
            </div>
          </div>

          {/* Mobile Compact Footer */}
          <div className="mt-1.5 flex shrink-0 items-center justify-between gap-2 md:hidden">
            <span className="font-mono-tabular text-[10px] font-medium text-[#6B4B39]">
              {sourceStats.words}w · {sourceStats.chars}c
            </span>
            <button
              type="button"
              onClick={handleTranslate}
              disabled={isLoading || !sourceText.trim()}
              className="clay-btn-espresso inline-flex min-h-[32px] items-center justify-center gap-1.5 rounded-[14px] px-3.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  <span>Translating...</span>
                </>
              ) : (
                <>
                  <Send className="h-3 w-3 text-[#D99B52]" aria-hidden="true" />
                  <span>Translate</span>
                </>
              )}
            </button>
          </div>

          {/* Desktop Action Bar & CTA */}
          <div className="hidden md:block">
            <PanelActionBar
              text={sourceText}
              onClear={handleClearSource}
              onLoadSample={handleLoadSample}
              sampleLabel={`Try ${sourceMeta.name}`}
            />

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#7A5B47]">
                Ctrl / ⌘ + Enter to translate · Built by{" "}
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
                onClick={handleTranslate}
                disabled={isLoading || !sourceText.trim()}
                className="clay-btn-espresso inline-flex min-h-[44px] items-center justify-center gap-2.5 px-6 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Translating...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 text-[#D99B52]" aria-hidden="true" />
                    <span>Translate to {targetMeta.name}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Central Squishy Swap Button (Desktop floating between columns) */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
          <button
            type="button"
            onClick={handleSwapLanguages}
            aria-label="Swap source and target languages and text"
            title="Swap languages & text"
            className="clay-btn-caramel pointer-events-auto flex h-13 w-13 items-center justify-center rounded-full text-[#2C1A12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C1A12]"
          >
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Target Language Panel */}
        <div className="clay-card flex min-h-0 min-w-0 flex-col justify-between p-2 sm:p-4 md:p-7">
          <div className="flex min-h-0 flex-1 flex-col md:block md:flex-none">
            {/* Mobile Compact Header */}
            <div className="mb-1 flex shrink-0 items-center justify-between gap-2 md:hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-semibold text-[#2C1A12]">
                  To · {targetMeta.name}
                </span>
                {targetMeta.dir === "rtl" && (
                  <span className="clay-badge-crema px-1.5 py-0.5 text-[9px] font-semibold text-[#C86D51]">
                    RTL
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleMobileCopy}
                disabled={!output?.translatedText}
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

            {/* Desktop Header */}
            <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
              <div>
                <span className="text-xs font-semibold text-[#6B4B39]">To Language</span>
                <h2 className="font-display text-xl font-semibold text-[#2C1A12]">
                  {targetMeta.name}{" "}
                  <span className="font-normal text-[#7A5B47]">· {targetMeta.nativeName}</span>
                </h2>
              </div>

              {targetMeta.dir === "rtl" && (
                <span className="clay-badge-crema px-3 py-1 text-[11px] font-semibold text-[#C86D51]">
                  RTL Active
                </span>
              )}
            </div>

            {/* Desktop Target 7-Language Quick-Select Clay Pill Bar */}
            <div
              className="mb-4 hidden flex-wrap gap-2 md:flex"
              role="radiogroup"
              aria-label="Target language"
            >
              {LANGUAGES.map((lang) => {
                const isSelected = lang.code === targetLang;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectTarget(lang.code)}
                    className={`${
                      isSelected ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                    } min-h-[38px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
                  >
                    <span>{lang.name}</span>
                    <span className={`ml-1.5 opacity-80 ${lang.code === "ur" ? "font-sans" : ""}`}>
                      {lang.nativeName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Output Well */}
            <div className="clay-inset min-h-0 flex-1 overflow-y-auto p-2.5 md:min-h-[232px] md:flex-none md:overflow-visible md:p-5">
              {isLoading ? (
                <EspressoSkeleton
                  label={
                    sourceText.length > 1100
                      ? `Translating full passage into ${targetMeta.name}...`
                      : `Translating into ${targetMeta.name}...`
                  }
                />
              ) : output?.translatedText ? (
                <div className="space-y-2.5">
                  <div
                    dir={targetMeta.dir}
                    lang={targetMeta.code}
                    className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-snug text-[#2C1A12] md:text-base md:leading-relaxed ${
                      targetMeta.dir === "rtl" ? "text-right" : "text-left"
                    } ${targetMeta.fontClass}`}
                  >
                    {output.translatedText}
                  </div>

                  {/* Mobile inline transliteration / note inside scrollable well */}
                  {(output.transliteration || output.linguisticNote) && (
                    <div className="space-y-1 border-t border-[#2C1A12]/10 pt-2 text-[11px] text-[#4A2E21] md:hidden">
                      {output.transliteration && (
                        <p className="break-words [overflow-wrap:anywhere]">
                          <span className="font-semibold text-[#C86D51]">Pronunciation: </span>
                          {output.transliteration}
                        </p>
                      )}
                      {output.linguisticNote && (
                        <p className="text-[#6B4B39]">
                          <span className="font-semibold text-[#6B7D5C]">Note: </span>
                          {output.linguisticNote}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-center md:min-h-[192px]">
                  <p className="font-display text-xs font-medium text-[#6B4B39] md:text-base">
                    Ready for {targetMeta.name}
                  </p>
                  <p className="mt-0.5 max-w-xs text-[10px] leading-snug text-[#8C6A55] md:mt-1 md:text-xs md:leading-relaxed">
                    Enter text above or load a sample, then tap Translate.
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

            {/* Desktop Transliteration & Linguistic Metadata */}
            {!isLoading && (output?.transliteration || output?.linguisticNote) && (
              <div className="clay-card-latte mt-4 hidden space-y-2.5 rounded-[22px] p-4 md:block">
                {output.transliteration && (
                  <div className="flex items-start gap-2.5">
                    <Volume2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D51]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold text-[#6B4B39]">
                        Transliteration / Pronunciation
                      </span>
                      <p className="mt-0.5 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-[#2C1A12]">
                        {output.transliteration}
                      </p>
                    </div>
                  </div>
                )}

                {output.linguisticNote && (
                  <div className="flex items-start gap-2.5 border-t border-[#2C1A12]/8 pt-2.5 first:border-t-0 first:pt-0">
                    <BookOpen
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7D5C]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-[11px] font-semibold text-[#6B4B39]">
                        Nuance &amp; Register Note
                      </span>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4A2E21]">
                        {output.linguisticNote}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="hidden md:block">
            <PanelActionBar
              text={output?.translatedText ?? ""}
              onClear={output ? () => setOutput(null) : undefined}
              readOnly
            />
          </div>
        </div>
      </div>

      {/* Mobile Language & Tone Selection Bottom Sheet */}
      <MobileBottomSheet
        open={sheetTarget !== null}
        title={
          sheetTarget === "tone"
            ? "Select Tone & Register"
            : sheetTarget === "source"
              ? "Select Source Language"
              : "Select Target Language"
        }
        subtitle={
          sheetTarget === "tone"
            ? "Shape how your translation reads"
            : "Any-to-any across all 7 supported scripts"
        }
        onClose={() => setSheetTarget(null)}
      >
        {sheetTarget === "tone"
          ? TONE_OPTIONS.map((option) => {
              const isSelected = option.id === tone;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setTone(option.id);
                    setSheetTarget(null);
                  }}
                  className={`${
                    isSelected ? "clay-pill-active" : "clay-pill text-[#2C1A12]"
                  } flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
                >
                  <div>
                    <span className="block text-sm font-bold">{option.label}</span>
                    <span className="block text-xs opacity-80">{option.caption}</span>
                  </div>
                  {isSelected && <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })
          : LANGUAGES.map((lang) => {
              const isSelected = lang.code === activeSheetCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    if (sheetTarget === "source") {
                      handleSelectSource(lang.code);
                    } else if (sheetTarget === "target") {
                      handleSelectTarget(lang.code);
                    }
                    setSheetTarget(null);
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
                    {lang.dir === "rtl" && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isSelected
                            ? "bg-[#FFFBF5]/20 text-[#FFFBF5]"
                            : "bg-[#EFE4D4] text-[#C86D51]"
                        }`}
                      >
                        RTL
                      </span>
                    )}
                  </div>

                  {isSelected && <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
      </MobileBottomSheet>
    </div>
  );
};
