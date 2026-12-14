import { useCallback, useEffect, useState } from "react";
import {
  Code2,
  ExternalLink,
  Feather,
  History,
  KeyRound,
  Languages,
  MapPin,
  MessageCircle,
  User,
} from "lucide-react";
import { BackdropCanvas } from "./components/BackdropCanvas";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { DeveloperModal } from "./components/DeveloperModal";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { MobileTabBar, type MobileNavTab } from "./components/MobileTabBar";
import { PolishWorkspace } from "./components/PolishWorkspace";
import { TranslatorWorkspace } from "./components/TranslatorWorkspace";
import { DEVELOPER_PROFILE } from "./data/developer";
import type { HistoryItem, StudioMode } from "./types/studio";

const HISTORY_STORAGE_KEY = "crema_quill_history_v1";
const MAX_HISTORY_ITEMS = 5;

function loadStoredHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [mode, setMode] = useState<StudioMode>("translate");
  const [mobileTab, setMobileTab] = useState<MobileNavTab>("translate");
  const [history, setHistory] = useState<HistoryItem[]>(() => loadStoredHistory());
  const [restoredItem, setRestoredItem] = useState<HistoryItem | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [showKeyBanner, setShowKeyBanner] = useState(true);
  const [creditsOpen, setCreditsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        if (active) {
          setApiConfigured(Boolean(data?.configured));
        }
      })
      .catch(() => {
        if (active) setApiConfigured(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleSaveHistory = useCallback((entry: Omit<HistoryItem, "id" | "createdAt">) => {
    const newItem: HistoryItem = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    setHistory((prev) => [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS));
  }, []);

  const handleSelectHistory = useCallback((item: HistoryItem) => {
    setMode(item.mode);
    setMobileTab(item.mode);
    setRestoredItem(item);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handleClearRestored = useCallback(() => {
    setRestoredItem(null);
  }, []);

  const handleDesktopModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setMobileTab(nextMode);
  };

  const handleMobileTabChange = (nextTab: MobileNavTab) => {
    setMobileTab(nextTab);
    if (nextTab === "translate" || nextTab === "polish" || nextTab === "chat") {
      setMode(nextTab);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToHistory = () => {
    const el = document.getElementById("recent-history");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const mobileScreenTitle =
    mobileTab === "translate"
      ? "Translator"
      : mobileTab === "polish"
        ? "Polish Studio"
        : mobileTab === "chat"
          ? "Everyday Chat"
          : "Saved History";

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden text-[#2C1A12] md:block md:h-auto md:min-h-screen md:overflow-visible">
      <BackdropCanvas />

      <div className="mx-auto flex min-h-0 w-full max-w-[1280px] flex-1 flex-col px-2.5 pb-1.5 pt-1.5 sm:px-5 md:block md:flex-none md:px-6 md:pb-16 md:pt-8 lg:px-10">
        {/* Compact Mobile App Header (< md) */}
        <header className="mb-1.5 flex h-9 shrink-0 items-center justify-between gap-2 md:hidden">
          <a href="/" className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <img
              src="/favicon.png"
              alt="Crema & Quill app icon"
              className="h-7 w-7 shrink-0 rounded-lg shadow-sm"
            />
            <span className="font-display truncate text-sm font-bold tracking-tight text-[#2C1A12] sm:text-base">
              Crema &amp; Quill
            </span>
          </a>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              aria-label={`Developer credits: ${DEVELOPER_PROFILE.name}`}
              className="clay-pill inline-flex min-h-[28px] items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold text-[#2C1A12] whitespace-nowrap"
            >
              <Code2 className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
              <span>{DEVELOPER_PROFILE.name}</span>
            </button>
            <span className="clay-badge-crema hidden px-2.5 py-0.5 text-[10px] font-semibold text-[#4A2E21] whitespace-nowrap sm:inline-flex">
              {mobileScreenTitle}
            </span>
          </div>
        </header>

        {/* Desktop Top Bar Contract (>= md): Brand wordmark — clean single-line nav — primary history jump */}
        <header className="mb-8 hidden items-center justify-between gap-8 md:flex">
          <a
            href="/"
            className="flex items-center gap-3 text-[#2C1A12] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
          >
            <img
              src="/favicon.png"
              alt="Crema & Quill app icon"
              className="h-11 w-11 rounded-2xl shadow-sm"
            />
            <span className="font-display text-2xl font-bold tracking-tight">Crema &amp; Quill</span>
          </a>

          <nav
            aria-label="Studio navigation"
            className="flex items-center gap-6 text-sm font-medium text-[#4A2E21]"
          >
            <button
              type="button"
              onClick={() => handleDesktopModeChange("translate")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#C86D51] ${
                mode === "translate"
                  ? "font-semibold text-[#2C1A12] underline decoration-[#C86D51] decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              Translator
            </button>
            <button
              type="button"
              onClick={() => handleDesktopModeChange("polish")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#C86D51] ${
                mode === "polish"
                  ? "font-semibold text-[#2C1A12] underline decoration-[#C86D51] decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              Polish Studio
            </button>
            <button
              type="button"
              onClick={() => handleDesktopModeChange("chat")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#C86D51] ${
                mode === "chat"
                  ? "font-semibold text-[#2C1A12] underline decoration-[#C86D51] decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              Everyday Chat
            </button>
            <a
              href="#recent-history"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#C86D51]"
            >
              History
            </a>
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#C86D51]"
            >
              Credits
            </button>
          </nav>

          <button
            type="button"
            onClick={scrollToHistory}
            className="clay-pill inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2C1A12] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
          >
            <History className="h-4 w-4 text-[#C86D51]" aria-hidden="true" />
            <span>Saved</span>
            <span className="clay-badge-crema font-mono-tabular px-2 py-0.5 text-[11px] font-bold">
              {history.length}
            </span>
          </button>
        </header>

        {/* Desktop Maximalist Editorial Hero & Tactile Mode Toggle (>= md) */}
        <section className="mb-8 hidden flex-col items-center text-center md:flex">
          <div className="clay-badge-crema mb-4 inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold text-[#4A2E21]">
            <span>Seven Scripts</span>
            <span aria-hidden="true" className="text-[#C86D51]">
              ·
            </span>
            <span>Any-to-Any Translation &amp; Editorial Polish</span>
          </div>

          <h1
            className="font-display max-w-3xl text-3xl font-bold leading-tight tracking-tight text-[#2C1A12] sm:text-4xl lg:text-[2.75rem]"
            style={{ textWrap: "balance" }}
          >
            Artisanal Language Translation &amp; Text-Polishing Studio
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4A2E21] sm:text-base">
            Move fluidly across Mandarin, English, Urdu, Irish, German, Korean, and Russian—or
            refine rough drafts with tailored editorial presets.
          </p>

          {/* Portfolio Developer Credit Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-[#4A2E21]">
            <span className="font-semibold text-[#2C1A12]">
              Portfolio Demo by {DEVELOPER_PROFILE.name}
            </span>
            <span aria-hidden="true" className="text-[#C86D51]">
              ·
            </span>
            <span>
              Age {DEVELOPER_PROFILE.age} · {DEVELOPER_PROFILE.location}
            </span>
            <span aria-hidden="true" className="text-[#C86D51]">
              ·
            </span>
            <a
              href={DEVELOPER_PROFILE.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#B95E43] underline decoration-[#C86D51]/50 underline-offset-4 transition-colors hover:text-[#2C1A12]"
            >
              <span>{DEVELOPER_PROFILE.portfolioDisplay}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="clay-pill ml-1 inline-flex min-h-[32px] items-center gap-1.5 px-3 py-1 text-[11px] font-semibold text-[#2C1A12] whitespace-nowrap shrink-0"
            >
              <User className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
              <span>Developer Card</span>
            </button>
          </div>

          {/* Ornamental Divider */}
          <div aria-hidden="true" className="my-4 flex items-center gap-3 text-[#C86D51]/70">
            <span className="h-[1px] w-12 bg-[#4A2E21]/15" />
            <span className="font-display text-sm italic text-[#6B4B39]">✦</span>
            <span className="h-[1px] w-12 bg-[#4A2E21]/15" />
          </div>

          {/* Tactile Claymorphic Segmented Mode Toggle */}
          <div
            role="tablist"
            aria-label="Workspace mode"
            className="clay-inset inline-flex flex-wrap items-center justify-center gap-2 p-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "translate"}
              onClick={() => handleDesktopModeChange("translate")}
              className={`${
                mode === "translate" ? "clay-btn-espresso" : "clay-pill text-[#4A2E21]"
              } inline-flex min-h-[44px] items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
            >
              <Languages
                className={`h-4 w-4 ${mode === "translate" ? "text-[#D99B52]" : "text-[#C86D51]"}`}
                aria-hidden="true"
              />
              <span>Any-to-Any Translator</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "polish"}
              onClick={() => handleDesktopModeChange("polish")}
              className={`${
                mode === "polish" ? "clay-btn-espresso" : "clay-pill text-[#4A2E21]"
              } inline-flex min-h-[44px] items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
            >
              <Feather
                className={`h-4 w-4 ${mode === "polish" ? "text-[#D99B52]" : "text-[#C86D51]"}`}
                aria-hidden="true"
              />
              <span>AI Text Polish Studio</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "chat"}
              onClick={() => handleDesktopModeChange("chat")}
              className={`${
                mode === "chat" ? "clay-btn-espresso" : "clay-pill text-[#4A2E21]"
              } inline-flex min-h-[44px] items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]`}
            >
              <MessageCircle
                className={`h-4 w-4 ${mode === "chat" ? "text-[#D99B52]" : "text-[#C86D51]"}`}
                aria-hidden="true"
              />
              <span>Everyday Chat</span>
            </button>
          </div>
        </section>

        {/* Friendly API Setup Notice if OPENROUTER_API_KEY is not yet configured */}
        {apiConfigured === false && showKeyBanner && (
          <div className="clay-card-latte mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2.5 border border-[#D99B52]/35 px-3.5 py-2.5 md:mb-6 md:gap-3 md:px-5 md:py-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="clay-pill flex h-9 w-9 shrink-0 items-center justify-center text-[#C86D51]">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-sm text-[#2C1A12]">
                <p className="font-semibold">OpenRouter API key needed for live AI requests</p>
                <p className="text-xs leading-relaxed text-[#4A2E21]">
                  Add <code className="font-mono-tabular font-semibold">OPENROUTER_API_KEY</code> to
                  your environment or AI Studio Secrets panel to enable live translations and text
                  polishing.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyBanner(false)}
              className="clay-pill min-h-[40px] px-4 py-1.5 text-xs font-semibold text-[#4A2E21] whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Mobile History Tab View (< md when mobileTab === "history") */}
        {mobileTab === "history" && (
          <div className="flex min-h-0 flex-1 flex-col md:hidden">
            <HistoryDrawer
              items={history}
              onSelect={handleSelectHistory}
              onClearHistory={handleClearHistory}
              mobileView
            />
          </div>
        )}

        {/* Active Workspace (always visible on md+, hidden on mobile only when viewing History tab) */}
        <main
          className={
            mobileTab === "history"
              ? "hidden md:block"
              : "flex min-h-0 flex-1 flex-col md:block"
          }
        >
          {mode === "translate" ? (
            <TranslatorWorkspace
              onSaveHistory={handleSaveHistory}
              restoredItem={restoredItem}
              onClearRestored={handleClearRestored}
            />
          ) : mode === "polish" ? (
            <PolishWorkspace
              onSaveHistory={handleSaveHistory}
              restoredItem={restoredItem}
              onClearRestored={handleClearRestored}
            />
          ) : (
            <ChatWorkspace />
          )}
        </main>

        {/* Desktop Recent History Drawer / Strip (>= md) */}
        <div id="recent-history" className="hidden md:block">
          <HistoryDrawer
            items={history}
            onSelect={handleSelectHistory}
            onClearHistory={handleClearHistory}
          />
        </div>

        {/* Developer Credits Showcase & Footer (>= md) */}
        <footer
          id="developer-credits"
          className="clay-card-latte mt-10 hidden items-center justify-between gap-6 p-6 md:flex"
        >
          <div className="flex min-w-0 items-center gap-4">
            <div className="clay-btn-caramel flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-[#2C1A12]">
              {DEVELOPER_PROFILE.initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B4B39]">
                <span className="font-semibold text-[#C86D51]">
                  {DEVELOPER_PROFILE.projectLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{DEVELOPER_PROFILE.role}</span>
              </div>
              <h2 className="font-display mt-0.5 text-xl font-bold text-[#2C1A12]">
                Designed &amp; Developed by {DEVELOPER_PROFILE.name}
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#4A2E21]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
                  <span>{DEVELOPER_PROFILE.location}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>Mandarin · English · Urdu · Irish · German · Korean · Russian</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="clay-pill inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2C1A12] whitespace-nowrap shrink-0"
            >
              <User className="h-3.5 w-3.5 text-[#C86D51]" aria-hidden="true" />
              <span>About Developer</span>
            </button>
            <a
              href={DEVELOPER_PROFILE.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="clay-btn-espresso inline-flex min-h-[42px] items-center gap-2 px-5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              <span>{DEVELOPER_PROFILE.portfolioDisplay}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#D99B52]" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </div>

      {/* Slim Always-Visible Mobile Portfolio Credit Bar (< md) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#2C1A12]/10 bg-[#EFE4D4]/90 px-2.5 py-0.5 text-[10px] leading-tight text-[#4A2E21] md:hidden">
        <button
          type="button"
          onClick={() => setCreditsOpen(true)}
          className="truncate text-left font-medium text-[#2C1A12]"
        >
          By <span className="font-bold">{DEVELOPER_PROFILE.name}</span> · {DEVELOPER_PROFILE.age} ·
          Lahore
        </button>
        <a
          href={DEVELOPER_PROFILE.portfolioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-bold text-[#B95E43] underline decoration-[#C86D51]/50 underline-offset-2 whitespace-nowrap"
        >
          <span>{DEVELOPER_PROFILE.portfolioDisplay}</span>
          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
        </a>
      </div>

      {/* Fixed Bottom Mobile App Navigation Bar (< md) */}
      <MobileTabBar
        activeTab={mobileTab}
        historyCount={history.length}
        onChangeTab={handleMobileTabChange}
      />

      <DeveloperModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />
    </div>
  );
}
