"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { classifyChatQuestion } from "../lib/chat/offlineFaq";

type ChatSource = { title: string; href: string };
type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
  sources?: ChatSource[];
};

function renderInline(text: string, sources: ChatSource[]) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g).filter(Boolean);
  return tokens.map((token, index) => {
    const citation = token.match(/^\[(\d+)\]$/);
    if (citation) {
      const source = sources[Number(citation[1]) - 1];
      return source ? (
        <a key={index} href={source.href} className="mx-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded bg-cyan-400/10 px-1 align-middle text-[10px] font-semibold text-cyan-200 hover:bg-cyan-400/20" aria-label={`Source ${citation[1]}: ${source.title}`}>
          {citation[1]}
        </a>
      ) : <span key={index} className="text-zinc-400">{token}</span>;
    }
    if (token.startsWith("**") && token.endsWith("**")) {
      return <strong key={index} className="font-semibold text-zinc-50">{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return <code key={index} className="rounded bg-black/30 px-1 py-0.5 font-mono text-[0.9em] text-cyan-100">{token.slice(1, -1)}</code>;
    }
    return <span key={index}>{token}</span>;
  });
}

function ChatAnswer({ text, sources }: { text: string; sources: ChatSource[] }) {
  const normalizedText = text.replace(/\s+(?=\d+[.)]\s)/g, "\n");
  const lines = normalizedText.split("\n").map((line) => line.trim()).filter(Boolean);

  return (
    <div className="space-y-2.5 text-[13px] leading-6 text-zinc-300">
      {lines.map((line, index) => {
        const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
        const bullet = line.match(/^[-*]\s+(.*)$/);
        const heading = line.match(/^#{1,3}\s+(.*)$/);
        if (numbered) {
          return (
            <div key={index} className="flex gap-2.5 rounded-xl border border-zinc-800/80 bg-black/20 p-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-xs font-bold text-cyan-200">{numbered[1]}</span>
              <p className="min-w-0 flex-1">{renderInline(numbered[2], sources)}</p>
            </div>
          );
        }
        if (bullet) {
          return <div key={index} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" /><p>{renderInline(bullet[1], sources)}</p></div>;
        }
        if (heading) {
          return <h3 key={index} className="pt-1 text-sm font-semibold text-white">{renderInline(heading[1], sources)}</h3>;
        }
        return <p key={index}>{renderInline(line, sources)}</p>;
      })}
    </div>
  );
}

type SpeechResultItem = { transcript: string };
type SpeechResult = { 0: SpeechResultItem; length: number };
type SpeechRecognitionEventLike = { results: ArrayLike<SpeechResult> };
type SpeechRecognitionErrorLike = { error?: string };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const initialMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! Ask about Abdullah’s skills, projects, experience, education, or availability. Common questions are answered locally; other questions search the portfolio.",
};

function makeMessage(role: ChatMessage["role"], text: string, sources?: ChatSource[]): ChatMessage {
  return { id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}`, role, text, sources };
}

export default function PortfolioChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [canUseVoice, setCanUseVoice] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const speechWindow = window as SpeechRecognitionWindow;
    setCanUseVoice(Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));
    setCanSpeak("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    setIsOnline(navigator.onLine);

    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && recognitionRef.current) recognitionRef.current.stop();
    if (!isOpen && speakingMessageId && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }
  }, [isOpen, speakingMessageId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  async function sendQuestion(question: string) {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isSending) return;

    setInput("");
    setVoiceError("");
    setMessages((current) => [...current, makeMessage("user", trimmedQuestion)]);

    const route = classifyChatQuestion(trimmedQuestion);
    if (route.kind === "faq") {
      const faq = route.faq;
      setMessages((current) => [
        ...current,
        makeMessage("assistant", faq.answer, faq.href ? [{ title: faq.title, href: faq.href }] : []),
      ]);
      return;
    }

    if (!navigator.onLine) {
      setMessages((current) => [
        ...current,
        makeMessage("assistant", "You’re offline, so I can only answer the built-in FAQs right now. Reconnect to ask other questions."),
      ]);
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmedQuestion }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "The assistant could not answer right now.");

      const sources = Array.isArray(data.sources)
        ? data.sources.filter((source: unknown): source is ChatSource =>
          Boolean(source) && typeof source === "object" &&
          typeof (source as ChatSource).title === "string" &&
          typeof (source as ChatSource).href === "string",
        )
        : [];
      setMessages((current) => [...current, makeMessage("assistant", data.answer, sources)]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        makeMessage("assistant", error instanceof Error ? error.message : "The assistant is temporarily unavailable."),
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(input);
  }

  function toggleReplySpeech(message: ChatMessage) {
    if (!canSpeak) return;
    if (speakingMessageId === message.id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    const utteranceText = message.text
      .replace(/\[(\d+)\]/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^\s*#{1,3}\s+/gm, "")
      .replace(/^\s*\d+[.)]\s+/gm, "")
      .replace(/^\s*[-*]\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim();
    const utterance = new SpeechSynthesisUtterance(utteranceText);
    utterance.lang = navigator.language || "en-US";
    utterance.onend = () => setSpeakingMessageId((current) => current === message.id ? null : current);
    utterance.onerror = () => setSpeakingMessageId((current) => current === message.id ? null : current);
    window.speechSynthesis.cancel();
    setSpeakingMessageId(message.id);
    window.speechSynthesis.speak(utterance);
  }

  function toggleVoiceInput() {
    const speechWindow = window as SpeechRecognitionWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice input is not available in this browser. You can still type your question.");
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    setVoiceError("");
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) setInput(transcript.slice(0, 500));
    };
    recognition.onerror = (event) => {
      setVoiceError(event.error === "not-allowed"
        ? "Allow microphone access in your browser to use voice input."
        : "Voice input stopped. You can type your question instead.");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }

  const starterQuestions = [
    "What skills does Abdullah use?",
    "What projects has he built?",
    "How can I contact Abdullah?",
  ];

  return (
    <div className="fixed bottom-5 right-5 z-[90] sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          role="dialog"
          aria-label="Portfolio assistant"
          className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-2xl sm:absolute sm:inset-auto sm:bottom-20 sm:right-0 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[min(25rem,calc(100vw-3rem))] sm:rounded-2xl"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-900/95 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300" aria-hidden="true">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3a7 7 0 0 0-7 7v3a3 3 0 0 0 3 3h1v-5H8a3 3 0 0 0-3 3" />
                  <path d="M12 3a7 7 0 0 1 7 7v3a3 3 0 0 1-3 3h-1v-5h1a3 3 0 0 1 3 3" />
                  <path d="M9 20h6" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-bold text-zinc-50">Portfolio assistant</h2>
                <p className="text-[11px] text-zinc-400">FAQs work offline · RAG searches portfolio content</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant" className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m18 6-12 12M6 6l12 12" /></svg>
            </button>
          </header>

          <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[92%] rounded-2xl px-3.5 py-3 ${message.role === "user" ? "rounded-br-md bg-gradient-to-r from-cyan-500 to-blue-600 text-sm leading-relaxed text-white" : "rounded-bl-md border border-zinc-800 bg-zinc-900 text-zinc-200"}`}>
                  {message.role === "assistant" ? <ChatAnswer text={message.text} sources={message.sources ?? []} /> : <p className="whitespace-pre-wrap">{message.text}</p>}
                  {message.role === "assistant" && canSpeak && (
                    <button
                      type="button"
                      onClick={() => toggleReplySpeech(message)}
                      aria-label={speakingMessageId === message.id ? "Stop reading reply aloud" : "Listen to reply"}
                      aria-pressed={speakingMessageId === message.id}
                      className={`mt-3 inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${speakingMessageId === message.id ? "border-rose-400/20 bg-rose-400/10 text-rose-200 hover:bg-rose-400/15" : "border-cyan-300/15 bg-cyan-400/10 text-cyan-200 hover:border-cyan-300/30 hover:bg-cyan-400/15"}`}
                    >
                      {speakingMessageId === message.id ? (
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                      ) : (
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
                      )}
                      {speakingMessageId === message.id ? "Stop" : "Listen"}
                    </button>
                  )}
                  {!!message.sources?.length && (
                    <div className="mt-3 border-t border-white/10 pt-2.5">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Sources</p>
                      <div className="flex flex-wrap gap-1.5">
                      {message.sources.map((source) => (
                        <a key={`${source.href}-${source.title}`} href={source.href} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950/70 px-2 py-1 text-[10px] font-medium text-cyan-200 transition-colors hover:border-cyan-400/40 hover:bg-cyan-400/5">
                          {source.title}
                          <span aria-hidden="true">↗</span>
                        </a>
                      ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 pl-1">
                {starterQuestions.map((question) => (
                  <button key={question} type="button" onClick={() => void sendQuestion(question)} className="rounded-full border border-zinc-700 px-3 py-2 text-left text-xs text-zinc-300 transition-colors hover:border-cyan-500/40 hover:text-cyan-200">
                    {question}
                  </button>
                ))}
              </div>
            )}

            {isSending && (
              <p role="status" className="w-fit rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-3 text-sm text-zinc-400">
                Searching portfolio sources…
              </p>
            )}
          </div>

          <div className="shrink-0 border-t border-zinc-800 bg-zinc-900/70 p-3">
            {!isOnline && <p role="status" className="mb-2 px-1 text-xs text-amber-300">Offline mode: built-in FAQs are available.</p>}
            {voiceError && <p role="alert" className="mb-2 px-1 text-xs text-rose-300">{voiceError}</p>}
            <form onSubmit={submitQuestion} className="flex items-end gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-2 focus-within:border-cyan-500/50">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value.slice(0, 500))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendQuestion(input);
                  }
                }}
                rows={1}
                maxLength={500}
                aria-label="Ask a question"
                placeholder="Ask about the portfolio…"
                className="max-h-28 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={!canUseVoice || isSending}
                aria-label={isListening ? "Stop voice input" : "Start voice input"}
                title={canUseVoice ? "Voice input (handled by your browser)" : "Voice input is not supported in this browser"}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isListening ? "bg-rose-500/20 text-rose-300" : "text-zinc-400 hover:bg-zinc-800 hover:text-cyan-200"}`}
              >
                {isListening ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" /></svg>
                )}
              </button>
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send question"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500 text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" /></svg>
              </button>
            </form>
            <p className="mt-2 px-1 text-[10px] leading-relaxed text-zinc-500">
              Non-FAQ questions are sent to Google Gemini. Portfolio questions include relevant public portfolio passages; general questions include a brief owner profile and skills context. Google’s free tier may use prompts to improve its products, so avoid sharing sensitive information. Voice dictation is handled by your browser and may need internet access.
            </p>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close portfolio assistant" : "Open portfolio assistant"}
        className="ml-auto flex h-14 w-14 items-center justify-center rounded-full border border-cyan-300/30 bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-[0_8px_30px_rgba(6,182,212,0.3)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
      >
        {isOpen ? (
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m18 6-12 12M6 6l12 12" /></svg>
        ) : (
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></svg>
        )}
      </button>
    </div>
  );
}
