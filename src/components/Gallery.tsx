import type { ReactNode } from "react";
import type { Tier } from "../lib/grades";
import { Sprite, type SpriteKind } from "./ui";

export function GalleryCard({ kind, icon, tier, title, sub, children, onClick }: { kind: SpriteKind; icon: number; tier: Tier; title: string; sub?: ReactNode; children?: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`tier-${tier} tier-card group flex gap-3 p-3 text-left transition hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--tier)_60%,transparent)]`}>
      <Sprite kind={kind} idx={icon} size={64} tier={tier} className="rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-tier">{title}</div>
        {sub && <div className="mt-0.5 flex flex-wrap gap-1 text-xs text-muted">{sub}</div>}
        {children && <div className="mt-2">{children}</div>}
      </div>
    </button>
  );
}

export function DetailHeader({ kind, icon, tier, title, alt, badges }: { kind: SpriteKind; icon: number; tier: Tier; title: string; alt?: string; badges?: ReactNode }) {
  return (
    <div className={`tier-${tier} flex items-center gap-4 pr-10`}>
      <Sprite kind={kind} idx={icon} size={88} tier={tier} className="rounded-2xl" />
      <div className="min-w-0">
        <h2 className="text-xl font-bold text-tier">{title}</h2>
        {alt && <p className="text-sm text-muted">{alt}</p>}
        {badges && <div className="mt-2 flex flex-wrap gap-1.5">{badges}</div>}
      </div>
    </div>
  );
}

export function GalleryGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}
