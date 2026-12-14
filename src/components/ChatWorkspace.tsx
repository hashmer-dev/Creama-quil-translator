import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Globe,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
} from "lucide-react";
import { DEVELOPER_PROFILE } from "../data/developer";
import { isRtlScript, LANGUAGE_MAP, LANGUAGES } from "../data/languages";
import type { ChatApiResponse, ChatMessage, SupportedLangCode } from "../types/studio";
import { ClayToast } from "./ClayToast";
import { MobileBottomSheet } from "./MobileBottomSheet";

const CHAT_STORAGE_KEY = "crema_quill_chat_v1";
const MAX_STORED_MESSAGES = 30;

const STARTER_PROMPTS = [
  "5 quick, cozy dinner ideas for tonight",
  "Write a warm birthday text for a friend",
  "How pour-over coffee differs from espresso",
  "Casual everyday greetings in Urdu",
];

function loadStoredMessages(): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-MAX_STORED_MESSAGES) : [];
  } catch {
    return [];
  }
}

export const ChatWorkspace: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadStoredMessages());
  const [input, setInput] = useState("");
  const [replyLanguage, setReplyLanguage] = useState<SupportedLangCode | "auto">("auto");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [langSheetOpen, setLangSheetOpen] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify(messages.slice(-MAX_STORED_MESSAGES))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading]);

  const selectedLangMeta = replyLanguage === "auto" ? null : LANGUAGE_MAP[replyLanguage];
  const inputIsRtl = replyLanguage === "ur" || isRtlScript(input);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    if (!overrideText) setInput("");
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.slice(-20).map((m) => ({ role: m.role, content: m.content })),
          language: replyLanguage,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (ChatApiResponse & { error?: string })
        | null;

      if (!response.ok || !data?.reply) {
        throw new Error(data?.error || `Chat failed with status ${response.status}.`);
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach the chat service. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setErrorMsg(null);
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col md:block md:h-auto">
      {errorMsg && <ClayToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      {/* Chat Controls Bar */}
      <div className="clay-card-latte mb-1.5 shrink-0 p-2 sm:p-4 md:mb-6 md:space-y-3 md:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="clay-pill flex h-7 w-7 shrink-0 items-center justify-center text-[#C86D51] md:h-10 md:w-10">
              <MessageCircle className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm font-semibold text-[#2C1A12] md:text-xl">
                Everyday Chat
              </h2>
              <p className="hidden text-xs text-[#6B4B39] sm:block">
                Everyday conversation &amp; language practice · By{" "}
                <a
                  href={DEVELOPER_PROFILE.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#B95E43] underline decoration-[#C86D51]/40 underline-offset-2"
                >
                  {DEVELOPER_PROFILE.name}
                </a>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Mobile Reply Language Trigger */}
            <button
              type="button"
              onClick={() => setLangSheetOpen(true)}
              className="clay-pill flex min-h-[30px] items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#2C1A12] md:hidden"
            >
              <Globe className="h-3 w-3 text-[#C86D51]" aria-hidden="true" />
              <span>{selectedLangMeta ? selectedLangMeta.name : "Auto"}</span>
              <ChevronDown className="h-3 w-3 text-[#6B4B39]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              disabled={messages.length === 0 && !isLoading}
              className="clay-pill inline-flex min-h-[30px] md:min-h-[38px] items-center gap-1 px-2.5 py-1 md:px-3.5 md:py-1.5 text-[11px] md:text-xs font-semibold text-[#4A2E21] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              <RotateCcw className="h-3 w-3 md:h-3.5 md:w-3.5 text-[#C86D51]" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Desktop Reply Language Pill Bar */}
        <div
          className="hidden flex-wrap items-center gap-2 border-t border-[#2C1A12]/8 pt-3.5 md:flex"
          role="radiogroup"
          aria-label="Reply language"
        >
          <span className="mr-1 text-xs font-semibold text-[#6B4B39]">Reply Language:</span>
          <button
            type="button"
            role="radio"
            aria-checked={replyLanguage === "auto"}
            onClick={() => setReplyLanguage("auto")}
            className={`${
              replyLanguage === "auto" ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
            } min-h-[36px] px-3.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0`}
          >
            Match My Language
          </button>
          {LANGUAGES.map((lang) => {
            const isSelected = replyLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setReplyLanguage(lang.code)}
                className={`${
                  isSelected ? "clay-pill-active" : "clay-pill text-[#4A2E21]"
                } min-h-[36px] px-3.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0`}
              >
                {lang.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chat Card — fills exact remaining phone height without outer scroll */}
      <div className="clay-card flex min-h-0 flex-1 flex-col p-2 sm:p-4 md:block md:flex-none md:p-7">
        {/* Inner Message Area */}
        <div className="clay-inset flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5 sm:p-4 md:h-[420px] md:flex-none md:gap-3 md:p-5">
          {messages.length === 0 ? (
            <div className="my-auto flex flex-col items-center justify-center py-2 text-center">
              <div className="clay-pill mb-2.5 flex h-10 w-10 items-center justify-center text-[#C86D51] md:mb-3 md:h-12 md:w-12">
                <MessageCircle className="h-4.5 w-4.5 md:h-5 md:w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#2C1A12] md:text-lg">
                Say hello or ask anything
              </h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#6B4B39] sm:text-sm">
                Chat naturally about your day, draft quick replies, or practice any of the 7
                languages.
              </p>

              <div className="mt-3 grid w-full max-w-2xl grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 md:mt-5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="clay-pill min-h-[38px] px-3.5 py-1.5 text-left text-xs font-semibold text-[#4A2E21] sm:min-h-[42px] sm:py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <p className="mt-3 text-[10px] font-medium text-[#7A5B47] md:text-[11px]">
                Portfolio Demo by {DEVELOPER_PROFILE.name} · Age {DEVELOPER_PROFILE.age} ·{" "}
                {DEVELOPER_PROFILE.location} ·{" "}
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
          ) : (
            <>
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                const msgRtl = isRtlScript(msg.content);
                const isCopied = copiedId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`w-full rounded-[20px] px-3.5 py-2.5 sm:px-4 sm:py-3 ${
                      isUser
                        ? "bg-gradient-to-br from-[#d7795b] to-[#b95e43] text-[#FFFBF5] shadow-[4px_4px_10px_rgba(154,72,47,0.18),inset_2px_2px_4px_rgba(255,232,220,0.35)]"
                        : "clay-card text-[#2C1A12]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isUser ? "text-[#FFFBF5]/85" : "text-[#C86D51]"
                        }`}
                      >
                        {isUser ? "You" : "Crema"}
                      </span>

                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#6B4B39] transition-colors hover:bg-[#EFE4D4]"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-[#6B7D5C]" aria-hidden="true" />
                              <span className="text-[#6B7D5C]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <p
                      dir={msgRtl ? "rtl" : "ltr"}
                      className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed sm:text-[15px] ${
                        msgRtl ? "font-urdu text-right" : "text-left"
                      }`}
                    >
                      {msg.content}
                    </p>
                  </div>
                );
              })}

              {isLoading && (
                <div
                  aria-live="polite"
                  className="clay-card flex w-full items-center gap-2.5 rounded-[20px] px-4 py-3 text-xs font-medium text-[#6B4B39]"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C86D51]" aria-hidden="true" />
                  <span>Crema is replying...</span>
                </div>
              )}
              <div ref={threadEndRef} />
            </>
          )}
        </div>

        {/* Fixed Bottom Composer inside the viewport */}
        <div className="mt-1.5 flex shrink-0 items-center gap-1.5 md:mt-4 md:gap-2">
          <div className="clay-textarea-well min-w-0 flex-1 px-3 py-1.5 md:px-4 md:py-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              dir={inputIsRtl ? "rtl" : "ltr"}
              placeholder={
                selectedLangMeta
                  ? `Message in ${selectedLangMeta.name}...`
                  : "Type a message..."
              }
              rows={1}
              aria-label="Chat message"
              className={`max-h-20 w-full resize-none bg-transparent text-sm leading-snug text-[#2C1A12] placeholder-[#9B7A64] focus:outline-none md:max-h-24 md:text-base ${
                inputIsRtl ? "font-urdu text-right" : "text-left"
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="clay-btn-espresso flex h-10 min-w-[42px] shrink-0 items-center justify-center gap-2 rounded-[14px] px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 md:h-12 md:min-w-[48px] md:rounded-[20px] md:px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <Send className="h-4 w-4 text-[#D99B52]" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Reply Language Bottom Sheet */}
      <MobileBottomSheet
        open={langSheetOpen}
        title="Reply Language"
        subtitle="Match your language automatically or choose one"
        onClose={() => setLangSheetOpen(false)}
      >
        <button
          type="button"
          onClick={() => {
            setReplyLanguage("auto");
            setLangSheetOpen(false);
          }}
          className={`${
            replyLanguage === "auto" ? "clay-pill-active" : "clay-pill text-[#2C1A12]"
          } flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
        >
          <div>
            <span className="block text-sm font-bold">Match My Language</span>
            <span className="block text-xs opacity-80">Reply in whatever language you write</span>
          </div>
          {replyLanguage === "auto" && <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
        </button>

        {LANGUAGES.map((lang) => {
          const isSelected = replyLanguage === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setReplyLanguage(lang.code);
                setLangSheetOpen(false);
              }}
              className={`${
                isSelected ? "clay-pill-active" : "clay-pill text-[#2C1A12]"
              } flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left`}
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
    </div>
  );
};
