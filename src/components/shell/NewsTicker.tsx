"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { newsEndpoint } from "@/lib/deployment";
import { useReducedMotionAfterHydration } from "@/lib/reduced-motion";
import type { NewsFeedResponse, NewsItem } from "@/lib/news-types";

const PIXELS_PER_SECOND = 42;
const FALLBACK_RETRY_SECONDS = 300;

const formatDate = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short" }).format(d);
};

const formatUpdated = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
};

function Headline({ item, hidden }: { item: NewsItem; hidden?: boolean }) {
  const date = formatDate(item.publishedAt);
  return (
    <li className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={hidden ? -1 : undefined}
        className="group flex items-center gap-2.5 whitespace-nowrap px-5 py-1 focus-visible:outline-offset-[-2px]"
      >
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full border-[1.5px] border-gold" />
        <span className="text-[14px] text-ivory/90 transition-colors group-hover:text-gold">{item.title}</span>
        <span className="text-[11px] tracking-[0.02em] text-muted">
          {item.category} · {item.publisher}
          {date ? ` · ${date}` : ""}
        </span>
        <span className="sr-only">(opens the original article in a new tab)</span>
      </a>
      <span aria-hidden="true" className="text-[15px] text-silver/40">
        /
      </span>
    </li>
  );
}

function StatusDot({ status }: { status: NewsFeedResponse["status"] | "loading" }) {
  if (status === "live")
    return (
      <span aria-hidden="true" className="relative flex h-2 w-2">
        <span className="anim-beacon-red absolute inset-0 rounded-full bg-signal-red" />
        <span className="anim-beacon-blue absolute inset-0 rounded-full bg-signal-blue" />
      </span>
    );
  const color = status === "cached" ? "bg-navy" : "bg-navy/35";
  return <span aria-hidden="true" className={`h-2 w-2 rounded-full ${color}`} />;
}

/**
 * Intelligence News ticker. Always the topmost element of the page.
 * Headlines come from /api/news, which only returns items retrieved from
 * configured feeds; nothing is generated on the client.
 */
export function NewsTicker() {
  const [feed, setFeed] = useState<NewsFeedResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotionAfterHydration();
  const groupRef = useRef<HTMLUListElement>(null);
  const [duration, setDuration] = useState(120);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const load = async () => {
      let next = FALLBACK_RETRY_SECONDS;
      try {
        const res = await fetch(newsEndpoint, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as NewsFeedResponse;
        if (cancelled) return;
        setFeed(json);
        setFailed(false);
        next = Math.max(60, json.refreshAfterSeconds);
      } catch {
        if (!cancelled) setFailed(true);
      }
      if (!cancelled) timer = setTimeout(load, next * 1000);
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const items = feed?.items ?? [];
  // Short lists are repeated so one group always spans wide screens and the
  // loop never shows a gap. Repeats are hidden from assistive technology.
  const MIN_LOOP_ITEMS = 8;
  const loop: { item: NewsItem; key: string; repeat: boolean }[] = [];
  if (items.length > 0) {
    for (let i = 0; loop.length < Math.max(MIN_LOOP_ITEMS, items.length); i++) {
      const item = items[i % items.length];
      loop.push({ item, key: `${item.id}-${i}`, repeat: i >= items.length });
    }
  }

  // Constant reading speed regardless of how many headlines there are.
  useLayoutEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    const measure = () => setDuration(Math.max(30, el.scrollWidth / PIXELS_PER_SECOND));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  const status: NewsFeedResponse["status"] | "loading" = feed
    ? feed.status
    : failed
      ? "unavailable"
      : "loading";
  const updated = formatUpdated(feed?.updatedAt ?? null);

  let body: React.ReactNode;
  if (status === "loading") {
    body = <p className="truncate px-5 text-[13px] text-muted">Retrieving verified headlines</p>;
  } else if (items.length === 0) {
    body = (
      <p className="truncate px-5 text-[13px] text-silver">
        <span className="md:hidden">Currently unavailable</span>
        <span className="hidden md:inline">
          Live intelligence news is currently unavailable. Headlines will appear automatically when
          verified sources respond.
        </span>
        {updated && <span className="text-muted"> Last update {updated}.</span>}
      </p>
    );
  } else if (reduce) {
    // "relative" keeps each headline's visually hidden label inside this
    // scroll box; without it the labels widen the whole page.
    body = (
      <div className="relative h-full overflow-x-auto">
        <ul className="flex h-full items-center" aria-label="Latest headlines">
          {items.map((item) => (
            <Headline key={item.id} item={item} />
          ))}
        </ul>
      </div>
    );
  } else {
    body = (
      <div className="ticker-viewport h-full overflow-hidden">
        <div
          className="ticker-track flex h-full w-max items-center"
          style={{ ["--marquee-duration" as string]: `${duration}s` }}
        >
          <ul ref={groupRef} className="flex items-center" aria-label="Latest headlines">
            {loop.map(({ item, key, repeat }) => (
              <Headline key={key} item={item} hidden={repeat} />
            ))}
          </ul>
          <ul className="flex items-center" aria-hidden="true">
            {loop.map(({ item, key }) => (
              <Headline key={`dup-${key}`} item={item} hidden />
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Intelligence news"
      className="relative z-40 h-[var(--ticker-h)] border-b border-silver/10 bg-[#0a1322]/92 backdrop-blur-md"
    >
      <div className="flex h-full items-center gap-2 pl-3 md:gap-3 md:pl-8 xl:pl-14">
        <div className="ticker-badge flex h-[28px] shrink-0 items-center gap-2 px-5 text-[12px] font-semibold tracking-[0.01em] md:h-[30px] md:px-7 md:text-[14px]">
          <StatusDot status={status} />
          Intelligence News
        </div>
        {status === "cached" && updated && (
          <span className="hidden shrink-0 text-[11px] text-muted lg:inline">Updated {updated}</span>
        )}
        <div className="flex h-full min-w-0 flex-1 items-center">{body}</div>
      </div>
    </section>
  );
}
