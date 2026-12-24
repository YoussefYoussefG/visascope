"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import {
  answerLocallyWithVisaData,
  DEFAULT_FIREBASE_AI_MODEL,
  isFirebaseAiAvailable,
  streamVisaAdvice,
  type ChatTurn,
} from "@/lib/firebaseAi";
import { cn } from "@/lib/utils";
import type { ExplorerData } from "@/types/database";

interface AiVisaAdvisorProps {
  explorerData: ExplorerData;
  watchlist: string[];
  combinedLabels: string[];
}

interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  engine?: "firebase_ai" | "local";
}

const SUGGESTED_PROMPTS = [
  "Where can I travel visa-free in Europe?",
  "What are my longest visa-free stays?",
  "Which countries offer e-Visa in Asia?",
  "Check my watchlist status",
];

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1.5" />;

    // Very lightweight bold + code inline rendering (safe React nodes, zero innerHTML)
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-700"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });

    if (trimmed.startsWith("- ")) {
      return (
        <div key={i} className="flex items-start gap-1.5 pl-1">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-500" />
          <span>{parts.slice(1)}</span>
        </div>
      );
    }

    return <p key={i}>{parts}</p>;
  });
}

export function AiVisaAdvisor({
  explorerData,
  watchlist,
  combinedLabels,
}: AiVisaAdvisorProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiLive, setAiLive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setAiLive(isFirebaseAiAvailable());
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  async function handleAsk(promptText: string) {
    const cleaned = promptText.trim();
    if (!cleaned || sending) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text: cleaned,
    };
    const modelId = `m-${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: modelId, role: "model", text: "", engine: aiLive ? "firebase_ai" : "local" },
    ]);
    setInput("");
    setSending(true);

    const history: ChatTurn[] = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    try {
      if (aiLive) {
        const res = await streamVisaAdvice({
          prompt: cleaned,
          history,
          explorerData,
          watchlist,
          combinedLabels,
          onChunk: (fullText) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelId ? { ...m, text: fullText, engine: "firebase_ai" } : m
              )
            );
          },
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === modelId ? { ...m, text: res.text, engine: "firebase_ai" } : m
          )
        );
      } else {
        const localReply = answerLocallyWithVisaData(
          cleaned,
          explorerData,
          watchlist,
          combinedLabels
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === modelId ? { ...m, text: localReply, engine: "local" } : m
          )
        );
      }
    } catch {
      // Graceful fallback to local dataset analyzer if Firebase AI call fails (e.g., App Check or API not enabled)
      const fallbackText =
        answerLocallyWithVisaData(cleaned, explorerData, watchlist, combinedLabels) +
        "\n\n*Fallback used: Firebase AI Logic returned an error; enable Gemini Developer API in Firebase Console to stream live Gemini responses.*";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === modelId ? { ...m, text: fallbackText, engine: "local" } : m
        )
      );
    } finally {
      setSending(false);
    }
  }

  const profileLabel =
    combinedLabels.length > 1
      ? combinedLabels.join(" + ")
      : explorerData.passport.iso3;

  return (
    <>
      {/* Floating Trigger */}
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:scale-105 hover:shadow-xl"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Ask AI</span>
        </button>
      )}

      {/* Chat Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="VisaScope AI Advisor"
          className="fixed bottom-5 right-5 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-2.5rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-3 text-white dark:border-slate-800">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Sparkles className="h-4 w-4" />
                <span>VisaScope AI Advisor</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-indigo-100">
                <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono font-semibold">
                  {profileLabel}
                </span>
                <span>
                  {aiLive
                    ? `Firebase AI Logic · ${DEFAULT_FIREBASE_AI_MODEL}`
                    : "Instant Local Data Engine"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Advisor"
              className="rounded-lg p-1 text-white/80 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            ref={scrollRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4"
          >
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Ask anything about visa-free destinations, stay durations,
                  e-Visa options, or your watchlist for{" "}
                  <strong>{profileLabel}</strong>.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleAsk(prompt)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                    msg.role === "user"
                      ? "ml-auto bg-indigo-600 text-white"
                      : "mr-auto space-y-1 border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
                  )}
                >
                  {msg.role === "user" ? (
                    msg.text
                  ) : msg.text ? (
                    renderFormattedText(msg.text)
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Thinking…
                    </span>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
          >
            <input
              type="text"
              enterKeyHint="send"
              aria-label="Ask VisaScope AI Advisor"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder={`Ask about ${profileLabel} travel rules...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send question"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
