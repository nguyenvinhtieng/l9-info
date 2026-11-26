import type { ReactNode } from "react";
import { cx } from "./ui";

export function NumInput({ label, value, onChange, min, max, step }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input
        type="number"
        value={Number.isFinite(value) ? value : ""}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          let n = Number(e.target.value);
          if (min != null) n = Math.max(min, n);
          if (max != null) n = Math.min(max, n);
          onChange(n);
        }}
        className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm text-text tabular-nums outline-none focus:border-gold/60"
      />
    </label>
  );
}

export function ResultCard({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: "warn" | "ok" }) {
  return (
    <div className={cx("rounded-xl border bg-bg/40 p-4", accent === "warn" ? "border-g6/40" : accent === "ok" ? "border-g2/40" : "border-line")}>
      <div className="text-xs text-muted">{label}</div>
      <div className={cx("mt-1 text-xl font-bold tabular-nums", accent === "warn" ? "text-g6" : accent === "ok" ? "text-g2" : "text-gold-2")}>{value}</div>
      {sub && <div className="mt-1 text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

export function QuickTargets({ values, onPick, current }: { values: number[]; onPick: (n: number) => void; current: number }) {
  return (
    <div className="flex flex-wrap gap-1">
      {values.map((v) => (
        <button key={v} onClick={() => onPick(v)} className={cx("h-7 rounded-md border px-2 text-xs tabular-nums", v === current ? "border-gold/60 bg-gold/15 text-gold-2" : "border-line text-muted hover:text-text")}>
          {v}
        </button>
      ))}
    </div>
  );
}

export function fmtHours(h: number, lang: "vi" | "en") {
  if (!Number.isFinite(h) || h <= 0) return "—";
  const d = Math.floor(h / 24), hh = Math.floor(h % 24), m = Math.round((h * 60) % 60);
  const D = lang === "vi" ? "ngày" : "d";
  return [d && `${d} ${D}`, hh && `${hh}h`, !d && m && `${m}m`].filter(Boolean).join(" ") || "< 1m";
}
