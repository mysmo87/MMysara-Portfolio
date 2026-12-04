"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { AdvisorAction, AdvisorContext, AdvisorPage, AdvisorStatus, ChatMessage } from "@/lib/advisor-types";
import { domains } from "@/content/domains";
import { isStaticDeployment } from "@/lib/deployment";
import { Icon } from "@/components/ui/Icon";

interface AdvisorChatProps {
  variant: "drawer" | "full" | "embedded";
  context?: AdvisorContext;
  /** Domain page and tab the visitor is on, sent as ids only. */
  page?: AdvisorPage;
  suggestions?: string[];
  autoFocus?: boolean;
}

const TAB_LABEL: Record<string, string> = {
  challenges: "Mission Challenges",
  solutions: "Solutions",
  architecture: "Interactive Architecture",
  "global-practice": "Global Practice",
  outlook: "Outlook",
};

const STATIC_STATUS: AdvisorStatus = {
  mode: "prototype",
  reason: "static_deployment",
  knowledge: { approved: 0, total: 0, draftIncluded: false, publishedChunks: 0 },
  limits: { maxMessageChars: 1000, maxHistory: 12 },
};

const DEFAULT_SUGGESTIONS = [
  "What is the advisory philosophy?",
  "Which solutions support border operations?",
  "How is the technology landscape structured?",
  "How does an engagement typically begin?",
];

/** Renders plain-text answers safely: paragraphs and simple dash lists only. */
function FormattedText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (isList) {
          return (
            <ul key={i} className="my-2 space-y-1.5">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-[0.6em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                  <span>{l.replace(/^\s*([-*•]|\d+[.)])\s+/, "").replace(/\*\*/g, "")}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="my-2 first:mt-0 last:mb-0">
            {block.replace(/\*\*/g, "")}
          </p>
        );
      })}
    </>
  );
}

function PrototypeNotice({ status }: { status: AdvisorStatus | null }) {
  const reason =
    status?.reason === "static_deployment"
      ? "This preview is hosted as a static site, which cannot run the assistant securely. It will be activated on a server deployment."
      : status?.reason === "no_approved_knowledge"
        ? "A provider is configured, but no knowledge has been approved for the advisor yet."
        : "No AI provider is connected in this environment.";
  return (
    <div className="rounded-xl border border-gold/25 bg-navy/40 p-5">
      <p className="kicker mb-3">Prototype</p>
      <p className="text-sm leading-relaxed text-ivory">
        The AI Advisor interface is ready, but the assistant is not active yet. No answers are
        simulated.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-silver">{reason}</p>
      <p className="mt-3 text-sm leading-relaxed text-silver">
        Once activated, it will answer questions using only explicitly approved information about the
        solution portfolio, technologies, methodology and vision.
      </p>
    </div>
  );
}

export function AdvisorChat({ variant, context, page, suggestions, autoFocus }: AdvisorChatProps) {
  const [status, setStatus] = useState<AdvisorStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeContext, setActiveContext] = useState<AdvisorContext | undefined>(context);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();

  // Follow a new context from the parent (for example a different solution).
  const [contextSlug, setContextSlug] = useState(context?.slug);
  if (context?.slug !== contextSlug) {
    setContextSlug(context?.slug);
    setActiveContext(context);
  }

  useEffect(() => {
    let cancelled = false;
    if (isStaticDeployment) {
      queueMicrotask(() => {
        if (!cancelled) setStatus(STATIC_STATUS);
      });
      return () => {
        cancelled = true;
      };
    }
    fetch("/api/advisor", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((s: AdvisorStatus) => !cancelled && setStatus(s))
      .catch(() => !cancelled && setStatusFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  const live = status?.mode === "live";
  const maxChars = status?.limits.maxMessageChars ?? 1000;
  const maxHistory = status?.limits.maxHistory ?? 12;

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || pending || !live) return;
      setError(null);
      const next: ChatMessage[] = [...messages, { role: "user", content }];
      setMessages(next);
      setInput("");
      setPending(true);

      let history = next.slice(-maxHistory);
      while (history.length && history[0].role !== "user") history = history.slice(1);

      try {
        const res = await fetch("/api/advisor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history.map(({ role, content }) => ({ role, content })),
            solution: activeContext?.slug,
            domain: page?.domain,
            tab: page?.domain ? page.tab : undefined,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          references?: string[];
          actions?: AdvisorAction[];
          error?: string;
          code?: string;
        };
        if (!res.ok || !data.reply) {
          if (data.code === "not_configured") {
            setStatus((s) => (s ? { ...s, mode: "prototype" } : s));
          }
          setMessages(next.slice(0, -1));
          setInput(content);
          setError(data.error ?? "The AI Advisor is temporarily unavailable.");
          return;
        }
        // Only links to this site's own pages are shown.
        const actions = (data.actions ?? []).filter((a) => typeof a.href === "string" && /^\/(domains|solutions)\//.test(a.href));
        setMessages([...next, { role: "assistant", content: data.reply, references: data.references, actions }]);
      } catch {
        setMessages(next.slice(0, -1));
        setInput(content);
        setError("The connection was interrupted. Please try again.");
      } finally {
        setPending(false);
      }
    },
    [messages, pending, live, maxHistory, activeContext, page],
  );

  const prompts = suggestions?.length ? suggestions : DEFAULT_SUGGESTIONS;
  const isFull = variant === "full";

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${variant === "embedded" ? "h-[560px]" : "h-full"}`}>
      {/* Status and context */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        {status === null && !statusFailed ? (
          <span className="meta">Checking availability</span>
        ) : live ? (
          <span className="meta flex items-center gap-2 text-silver">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
            Live · grounded in approved knowledge
            {status?.knowledge.draftIncluded && (
              <span className="text-gold/80">· draft knowledge enabled for review</span>
            )}
          </span>
        ) : (
          <span className="meta flex items-center gap-2 text-gold/80">
            <span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden="true" />
            Prototype · not connected
          </span>
        )}
        {!activeContext && page?.domain && (
          <span className="ml-auto flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-silver">
            <span className="meta text-[10px]">Context</span>
            <span className="text-ivory">
              {domains.find((d) => d.id === page.domain)?.shortName}
              {page.tab && TAB_LABEL[page.tab] ? ` · ${TAB_LABEL[page.tab]}` : ""}
            </span>
          </span>
        )}
        {activeContext && (
          <span className="ml-auto flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-silver">
            <span className="meta text-[10px]">Context</span>
            <span className="text-ivory">{activeContext.name}</span>
            <button
              type="button"
              onClick={() => setActiveContext(undefined)}
              className="text-muted transition-colors hover:text-gold"
              aria-label="Remove solution context"
            >
              <Icon name="close" size={14} />
            </button>
          </span>
        )}
      </div>

      {/* Conversation */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-5 py-6"
        aria-live="polite"
        aria-busy={pending}
      >
        <div className={`mx-auto flex flex-col gap-5 ${isFull ? "max-w-3xl" : ""}`}>
          {(statusFailed || (status && !live)) && <PrototypeNotice status={status} />}

          {messages.length === 0 && (
            <div>
              <p className={`font-display font-medium text-ivory ${isFull ? "text-4xl" : "text-2xl"}`}>
                How can I help?
              </p>
              <p className="mt-2 text-sm text-silver">
                Ask about the solution portfolio, technologies, delivery approach or advisory vision.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={!live}
                    onClick={() => send(p)}
                    className="rounded-full border border-line px-3.5 py-2 text-left text-[13px] text-silver transition-colors enabled:hover:border-gold/50 enabled:hover:text-ivory disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md border border-gold/25 bg-gold/[0.06] px-4 py-3 text-sm leading-relaxed text-ivory">
                <span className="sr-only">You: </span>
                {m.content}
              </div>
            ) : (
              <div key={i} className="max-w-[92%] border-l border-gold/50 pl-4 text-sm leading-relaxed text-silver">
                <span className="sr-only">Advisor: </span>
                <FormattedText text={m.content} />
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested pages">
                    {m.actions.map((a) => (
                      <Link
                        key={a.href}
                        href={a.href}
                        className="flex items-center gap-1.5 rounded-lg border border-gold/30 bg-gold/[0.05] px-3 py-1.5 text-[12px] text-ivory transition-colors hover:border-gold/60"
                      >
                        {a.label}
                        <Icon name="arrow-right" size={12} className="text-gold" />
                      </Link>
                    ))}
                  </div>
                )}
                {m.references && m.references.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="meta text-[10px]">Grounded in</span>
                    {m.references.map((r) => (
                      <span key={r} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-silver">
                        {r}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}

          {pending && (
            <div className="flex items-center gap-1.5 pl-4" aria-label="The advisor is responding">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="anim-beacon-red h-1.5 w-1.5 rounded-full bg-gold"
                  style={{ animationDelay: `${i * 0.25}s`, animationDuration: "1.2s" }}
                />
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="border-l border-signal-red/60 pl-4 text-sm text-silver">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Composer */}
      <form
        className="border-t border-line px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <div className={`mx-auto ${isFull ? "max-w-3xl" : ""}`}>
          <label htmlFor={inputId} className="sr-only">
            Your question
          </label>
          <div className="flex items-end gap-3 rounded-xl border border-line bg-abyss/50 px-4 py-3 focus-within:border-gold/50">
            <textarea
              id={inputId}
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={maxChars}
              disabled={!live || pending}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder={live ? "Ask a question" : "Available once the advisor is activated"}
              className="max-h-40 min-h-[24px] flex-1 resize-none bg-transparent text-sm text-ivory outline-none placeholder:text-muted disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={!live || pending || !input.trim()}
              className="flex h-8 w-8 items-center justify-center text-gold transition-opacity disabled:opacity-30"
              aria-label="Send"
            >
              <Icon name="send" size={18} />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-[11px] leading-snug text-muted">
              Answers draw only on approved information and are not formal advice.
            </p>
            <div className="flex shrink-0 items-center gap-4">
              {live && (
                <span className="font-mono text-[10px] text-muted">
                  {input.length}/{maxChars}
                </span>
              )}
              {variant !== "full" && (
                <Link
                  href={activeContext ? `/advisor?solution=${activeContext.slug}` : "/advisor"}
                  className="meta flex items-center gap-1.5 text-silver transition-colors hover:text-gold"
                >
                  Full screen <Icon name="expand" size={13} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
