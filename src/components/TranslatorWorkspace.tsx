import React, { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, BookOpen, Check, ChevronDown, Loader2, Send, Volume2 } from "lucide-react";
import { LANGUAGE_MAP, LANGUAGES, TONE_OPTIONS } from "../data/languages";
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
  const [sheetTarget, setSheetTarget] = useState<"source" | "target" | null>(null);

  const outputCardRef = useRef<HTMLDivElement | null>(null);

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

  const handleTranslate = async () => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setErrorMsg("Please enter or load a sample passage before translating.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    if (window.innerWidth < 768) {
      window.setTimeout(() => {
        outputCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 120);
    }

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

  return (
    <div>
      {errorMsg && <ClayToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      {/* Mobile App Language Pair Dock (< md) */}
      <div className="clay-card-latte mb-4 p-3 md:hidden">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetTarget("source")}
            aria-label={`Source language: ${sourceMeta.name}. Tap to change`}
            className="clay-pill flex min-h-[48px] items-center justify-between gap-2 px-3.5 py-2 text-left"
          >
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#7A5B47]">
                From
              </span>
              <span className="block truncate text-xs font-bold text-[#2C1A12]">
                {sourceMeta.name}
              </span>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#C86D51]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleSwapLanguages}
            aria-label="Swap languages and text"
            className="clay-btn-caramel flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[#2C1A12]"
          >
            <ArrowLeftRight className="h-4.5 w-4.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSheetTarget("target")}
            aria-label={`Target language: ${targetMeta.name}. Tap to change`}
            className="clay-pill flex min-h-[48px] items-center justify-between gap-2 px-3.5 py-2 text-left"
          >
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#7A5B47]">
                To
              </span>
              <span className="block truncate text-xs font-bold text-[#2C1A12]">
                {targetMeta.name}
              </span>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#C86D51]" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile Horizontal Swipeable Tone Strip */}
        <div
          className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-0.5 pt-1"
          role="group"
          aria-label="Translation tone"
        >
          {TONE_OPTIONS.map((option) => {
            const active = tone === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTone(option.id)}
                className={`${
                  active ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                } min-h-[44px] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0`}
              >
                {option.label}
              </button>
            );
          })}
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

      {/* Dual-Pane Clay Workspace */}
      <div className="relative grid grid-cols-1 items-stretch gap-4 md:gap-6 lg:grid-cols-2">
        {/* Source Language Panel */}
        <div className="clay-card flex min-w-0 flex-col justify-between p-4 sm:p-6 md:p-7">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
              <div>
                <span className="text-[11px] font-semibold text-[#6B4B39] md:text-xs">
                  From Language
                </span>
                <h2 className="font-display text-lg font-semibold text-[#2C1A12] md:text-xl">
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
            <div className="clay-textarea-well p-3.5 sm:p-4">
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onKeyDown={handleKeyDown}
                dir={sourceMeta.dir}
                lang={sourceMeta.code}
                placeholder={sourceMeta.placeholder}
                rows={5}
                aria-label={`Source text in ${sourceMeta.name}`}
                className={`min-h-[140px] w-full resize-y bg-transparent text-base leading-relaxed text-[#2C1A12] placeholder-[#9B7A64] focus:outline-none md:min-h-[200px] ${
                  sourceMeta.dir === "rtl" ? "text-right" : "text-left"
                } ${sourceMeta.fontClass}`}
              />
            </div>
          </div>

          <div>
            <PanelActionBar
              text={sourceText}
              onClear={handleClearSource}
              onLoadSample={handleLoadSample}
              sampleLabel={`Try ${sourceMeta.name}`}
            />

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="hidden text-xs text-[#7A5B47] md:inline">
                Tip: Press Ctrl / ⌘ + Enter to translate
              </span>

              <button
                type="button"
                onClick={handleTranslate}
                disabled={isLoading || !sourceText.trim()}
                className="clay-btn-espresso inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto md:min-h-[44px] md:py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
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
        <div
          ref={outputCardRef}
          className="clay-card flex min-w-0 flex-col justify-between p-4 sm:p-6 md:p-7"
        >
          <div>
            <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
              <div>
                <span className="text-[11px] font-semibold text-[#6B4B39] md:text-xs">
                  To Language
                </span>
                <h2 className="font-display text-lg font-semibold text-[#2C1A12] md:text-xl">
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
            <div className="clay-inset min-h-[168px] p-4 sm:p-5 md:min-h-[232px]">
              {isLoading ? (
                <EspressoSkeleton
                  label={
                    sourceText.length > 1100
                      ? `Translating full passage into ${targetMeta.name}...`
                      : `Translating into ${targetMeta.name}...`
                  }
                />
              ) : output?.translatedText ? (
                <div
                  dir={targetMeta.dir}
                  lang={targetMeta.code}
                  className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-base leading-relaxed text-[#2C1A12] ${
                    targetMeta.dir === "rtl" ? "text-right" : "text-left"
                  } ${targetMeta.fontClass}`}
                >
                  {output.translatedText}
                </div>
              ) : (
                <div className="flex h-full min-h-[132px] flex-col items-center justify-center text-center md:min-h-[192px]">
                  <p className="font-display text-base font-medium text-[#6B4B39]">
                    Ready for {targetMeta.name}
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8C6A55]">
                    Enter text or load a sample above, pick your register, and tap Translate.
                  </p>
                </div>
              )}
            </div>

            {/* Transliteration & Linguistic Metadata */}
            {!isLoading && (output?.transliteration || output?.linguisticNote) && (
              <div className="clay-card-latte mt-4 space-y-2.5 rounded-[22px] p-4">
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

          <PanelActionBar
            text={output?.translatedText ?? ""}
            onClear={output ? () => setOutput(null) : undefined}
            readOnly
          />
        </div>
      </div>

      {/* Mobile Language Selection Bottom Sheet */}
      <MobileBottomSheet
        open={sheetTarget !== null}
        title={sheetTarget === "source" ? "Select Source Language" : "Select Target Language"}
        subtitle="Any-to-any across all 7 supported scripts"
        onClose={() => setSheetTarget(null)}
      >
        {LANGUAGES.map((lang) => {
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
              } flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">{lang.name}</span>
                <span
                  className={`text-sm opacity-80 ${lang.code === "ur" ? "font-sans" : ""}`}
                >
                  {lang.nativeName}
                </span>
                {lang.dir === "rtl" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isSelected ? "bg-[#FFFBF5]/20 text-[#FFFBF5]" : "bg-[#EFE4D4] text-[#C86D51]"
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
