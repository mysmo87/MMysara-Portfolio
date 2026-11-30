"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

interface ClockState {
  date: string;
  time: string;
  zone: string;
  zoneName: string;
  iso: string;
}

function read(): ClockState {
  const now = new Date();
  const zoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now);
  const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(now);
  const zonePart = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName");
  return { date, time, zone: zonePart?.value ?? zoneName, zoneName, iso: now.toISOString() };
}

/** Live date, time and time zone in the visitor's own locale and time zone. */
export function LiveClock({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<ClockState | null>(null);

  useEffect(() => {
    const tick = () => setState(read());
    tick();
    let interval: ReturnType<typeof setInterval> | undefined;
    // Align updates with the start of each second so minutes roll over on time.
    const align = setTimeout(() => {
      tick();
      interval = setInterval(tick, 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(align);
      if (interval) clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex items-center gap-5 text-[15px] text-ivory/90 xl:gap-6">
      {!compact && (
        <>
          <span className="hidden items-center gap-2.5 lg:flex">
            <Icon name="calendar" size={22} strokeWidth={1.2} className="text-silver" />
            <span className="min-w-[9.5rem]">{state?.date ?? " "}</span>
          </span>
          <span aria-hidden="true" className="hidden h-8 w-px bg-silver/25 lg:block" />
        </>
      )}
      <span className="flex items-center gap-2.5">
        <Icon name="clock" size={22} strokeWidth={1.2} className="text-silver" />
        <time dateTime={state?.iso} className="tabular-nums" title={state?.zoneName}>
          {state ? `${state.time} (${state.zone})` : " "}
        </time>
      </span>
    </div>
  );
}
