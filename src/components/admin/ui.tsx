"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export const STATUS_STYLE: Record<string, string> = {
  uploaded: "border-silver/30 text-silver",
  processing: "border-signal-blue/50 text-[#8fb3ff]",
  sanitization_required: "border-signal-red/50 text-[#ff9a9d]",
  pending_review: "border-gold/50 text-gold",
  approved: "border-emerald-400/40 text-emerald-300",
  indexed: "border-emerald-400/40 text-emerald-300",
  published: "border-emerald-300/70 bg-emerald-400/10 text-emerald-200",
  archived: "border-silver/20 text-muted",
  rejected: "border-silver/20 text-muted",
  failed: "border-signal-red/60 bg-signal-red/10 text-[#ff9a9d]",
};

export const STATUS_LABEL: Record<string, string> = {
  uploaded: "Uploaded",
  processing: "Processing",
  sanitization_required: "Sanitization Required",
  pending_review: "Pending Review",
  approved: "Approved",
  indexed: "Indexed",
  published: "Published",
  archived: "Archived",
  rejected: "Rejected",
  failed: "Failed",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status] ?? "border-line text-silver"}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "gold" | "red" | "blue" | "green" }) {
  const tones = {
    neutral: "border-line text-silver",
    gold: "border-gold/40 text-gold",
    red: "border-signal-red/50 text-[#ff9a9d]",
    blue: "border-signal-blue/50 text-[#8fb3ff]",
    green: "border-emerald-400/40 text-emerald-300",
  };
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${tones[tone]}`}>{children}</span>;
}

export function Panel({ title, actions, children, className = "" }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-navy/40 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="text-[15px] font-medium text-ivory">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-ivory md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-3xl text-sm text-silver">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

type Variant = "primary" | "secondary" | "danger" | "ghost";

export function Button({ variant = "secondary", busy, children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: "border-gold bg-gold text-midnight hover:bg-[#ead3a5]",
    secondary: "border-line text-ivory hover:border-gold/50",
    danger: "border-signal-red/50 text-[#ff9a9d] hover:bg-signal-red/10",
    ghost: "border-transparent text-silver hover:text-ivory",
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {busy && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-signal-blue/30 bg-signal-blue/[0.06] text-silver",
    warn: "border-gold/40 bg-gold/[0.06] text-ivory/90",
    error: "border-signal-red/50 bg-signal-red/[0.08] text-[#ffb3b5]",
    success: "border-emerald-400/40 bg-emerald-400/[0.07] text-emerald-200",
  };
  return <div role={tone === "error" ? "alert" : undefined} className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${tones[tone]}`}>{children}</div>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "gold" | "red" }) {
  return (
    <div className="rounded-2xl border border-line bg-navy/40 px-5 py-4">
      <p className="meta">{label}</p>
      <p className={`mt-2 text-3xl font-medium tabular-nums ${tone === "red" ? "text-[#ff9a9d]" : tone === "gold" ? "text-gold" : "text-ivory"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-silver">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-lg border border-line bg-abyss/60 px-3 py-2 text-sm text-ivory outline-none placeholder:text-muted focus:border-gold/60";

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}
