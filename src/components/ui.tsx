import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useManifest, useMarketIcons } from "../data/store";
import { useLang } from "../lib/i18n";
import type { Tier } from "../lib/grades";
import { tierName } from "../lib/grades";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Goes back in history when we navigated here in-app; otherwise falls back to `to`. */
export function BackButton({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate();
  const loc = useLocation();
  return (
    <button
      onClick={() => (loc.key !== "default" ? navigate(-1) : navigate(to))}
      className="mb-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted transition hover:bg-white/5 hover:text-text"
    >
      ← {label}
    </button>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-wide text-gold-2 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) {
  const [local, setLocal] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setLocal(value);
    }
  }, [value]);
  useEffect(() => {
    if (local === last.current) return;
    const h = setTimeout(() => {
      last.current = local;
      onChange(local);
    }, 180);
    return () => clearTimeout(h);
  }, [local, onChange]);
  return (
    <div className="relative flex-1 min-w-[220px]">
      <svg className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        autoFocus={autoFocus}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-line bg-bg/60 pr-10 pl-10 text-sm outline-none placeholder:text-muted/70 focus:border-gold/60 focus:ring-2 focus:ring-gold/15"
      />
      {local && (
        <button onClick={() => setLocal("")} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-text" aria-label="Clear">
          ×
        </button>
      )}
    </div>
  );
}

export interface Opt { value: string; label: ReactNode; tier?: Tier }

export function Chips({ options, value, onChange }: { options: Opt[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-8 rounded-full border px-3 text-xs font-medium transition",
              o.tier && `tier-${o.tier}`,
              active
                ? o.tier
                  ? "border-[var(--tier)] bg-[color-mix(in_oklab,var(--tier)_18%,transparent)] text-tier"
                  : "border-gold/60 bg-gold/15 text-gold-2"
                : cx("border-line bg-panel-2/60 hover:border-white/20", o.tier ? "text-tier" : "text-muted hover:text-text"),
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Select({ label, value, onChange, options }: { label?: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      {label && <span className="whitespace-nowrap">{label}</span>}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-line bg-bg/60 px-2.5 text-sm text-text outline-none focus:border-gold/60">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NumField({ label, value, onChange, placeholder, min, max, className }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; min?: number; max?: number; className?: string }) {
  return (
    <label className={cx("flex items-center gap-2 text-xs text-muted", className)}>
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-20 rounded-lg border border-line bg-bg/60 px-2.5 text-sm text-text outline-none focus:border-gold/60"
      />
    </label>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="panel mb-4 flex flex-col gap-3 p-3 sm:p-4">{children}</div>;
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("flex flex-wrap items-center gap-3", className)}>{children}</div>;
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  const nums: (number | "…")[] = [];
  const add = (n: number) => nums[nums.length - 1] !== n && nums.push(n);
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) add(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const btn = "grid h-9 min-w-9 place-items-center rounded-lg border px-2.5 text-sm transition disabled:opacity-30";
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
      <button className={cx(btn, "border-line hover:border-white/20")} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous">
        ‹
      </button>
      {nums.map((n, i) =>
        n === "…" ? (
          <span key={`e${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <button key={n} onClick={() => onPage(n)} className={cx(btn, n === page ? "border-gold/60 bg-gold/15 font-semibold text-gold-2" : "border-line text-muted hover:border-white/20 hover:text-text")}>
            {n}
          </button>
        ),
      )}
      <button className={cx(btn, "border-line hover:border-white/20")} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next">
        ›
      </button>
    </nav>
  );
}

export function ResultMeta({ total, start, shown, unit }: { total: number; start: number; shown: number; unit: string }) {
  const { t } = useLang();
  return (
    <div className="mb-2 px-1 text-xs text-muted">
      {total === 0 ? t("Không có kết quả", "No results") : `${(start + 1).toLocaleString()}–${(start + shown).toLocaleString()} / ${total.toLocaleString()} ${unit}`}
    </div>
  );
}

export function Loading({ label }: { label?: string }) {
  const { t } = useLang();
  return (
    <div className="panel flex flex-col items-center justify-center gap-3 py-20 text-sm text-muted">
      <div className="size-8 animate-spin rounded-full border-2 border-line border-t-gold" />
      {label ?? t("Đang tải dữ liệu…", "Loading data…")}
    </div>
  );
}

export function Empty({ children }: { children?: ReactNode }) {
  const { t } = useLang();
  return <div className="panel py-16 text-center text-sm text-muted">{children ?? t("Không tìm thấy kết quả phù hợp.", "Nothing matches your filters.")}</div>;
}

export function Badge({ children, className, tier }: { children: ReactNode; className?: string; tier?: Tier }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        tier ? `tier-${tier} bg-[color-mix(in_oklab,var(--tier)_15%,transparent)] text-tier` : "bg-white/5 text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function TierBadge({ tier }: { tier: Tier }) {
  const { lang } = useLang();
  return <Badge tier={tier}>{tierName(tier, lang)}</Badge>;
}

export type SpriteKind = "item" | "avatar" | "vehicle" | "emblem";

/** Pass `id` (item ID) to prefer the sharper NEXT Market icon when one has been synced. */
export function Sprite({ kind, idx, id, size = 36, tier, className }: { kind: SpriteKind; idx: number; id?: number; size?: number; tier?: Tier; className?: string }) {
  const m = useManifest()?.sprites?.[kind];
  const market = useMarketIcons();
  const src = kind === "item" && id !== undefined ? market?.[id]?.url : undefined;
  let sprite: React.CSSProperties | undefined;
  if (!src && m && idx >= 0) {
    const col = idx % m.cols, row = Math.floor(idx / m.cols);
    sprite = {
      backgroundImage: `url(${m.url})`,
      backgroundSize: `${m.cols * size}px ${m.rows * size}px`,
      backgroundPosition: `-${col * size}px -${row * size}px`,
    };
  }
  return (
    <span className={cx("icon-frame inline-block shrink-0 overflow-hidden rounded-lg", tier && `tier-${tier}`, className)} style={{ width: size, height: size }}>
      {src ? <img src={src} alt="" loading="lazy" className="size-full object-contain" /> : sprite && <span className="block size-full bg-no-repeat" style={sprite} />}
    </span>
  );
}

export function Drawer({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onClose} />
      <aside className={cx("relative flex h-full w-full flex-col overflow-y-auto border-l border-line bg-panel shadow-2xl", wide ? "max-w-3xl" : "max-w-xl")}>
        <button onClick={onClose} className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-lg text-xl text-muted hover:bg-white/5 hover:text-text" aria-label="Close">
          ×
        </button>
        <div className="p-5 sm:p-6">{children}</div>
      </aside>
    </div>
  );
}

export function Section({ title, children, right }: { title: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-widest text-gold/90 uppercase">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export function StatGrid({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map(([k, v], i) => (
        <div key={i} className="rounded-xl border border-line bg-bg/40 px-3 py-2">
          <dt className="text-[11px] text-muted">{k}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Renders "a · b · c" stat strings as a list of pills. */
export function StatList({ text, className }: { text?: string; className?: string }) {
  if (!text) return <span className="text-muted">—</span>;
  const parts = text.split(/\s+·\s+/).filter(Boolean);
  return (
    <ul className={cx("flex flex-wrap gap-1", className)}>
      {parts.map((p, i) => (
        <li key={i} className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-xs text-text/90">
          {p}
        </li>
      ))}
    </ul>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="panel overflow-x-auto">{children}</div>;
}

export function Tabs({ tabs, value, onChange }: { tabs: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-panel/80 p-1">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx("h-9 rounded-lg px-4 text-sm font-medium transition", t.value === value ? "bg-gold/15 text-gold-2" : "text-muted hover:text-text")}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
