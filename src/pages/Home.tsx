import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon, useNav } from "../components/Layout";
import { Badge, SearchBox, Sprite } from "../components/ui";
import { useDataset, useManifest } from "../data/store";
import { itemTier, mobGradeName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";

function QuickSearch() {
  const { t, L, lang } = useLang();
  const [q, setQ] = useState("");
  const active = q.trim().length >= 2;
  const drops = useDataset("drops");
  const mons = useDataset("monsters");

  const res = useMemo(() => {
    if (!active) return null;
    const m = matcher(q);
    return {
      items: drops ? drops.items.filter((i) => m(i.s)).slice(0, 8) : [],
      mobs: mons ? mons.mobs.filter((x) => m(x.s)).slice(0, 8) : [],
    };
  }, [q, active, drops, mons]);

  return (
    <div className="relative">
      <SearchBox value={q} onChange={setQ} placeholder={t("Tìm nhanh vật phẩm hoặc quái/boss (có/không dấu, VI/EN, ID)…", "Quick search items or monsters (VI/EN, ID)…")} />
      {res && (
        <div className="panel absolute inset-x-0 top-full z-20 mt-2 grid gap-4 p-3 shadow-2xl sm:grid-cols-2">
          <div>
            <div className="mb-1.5 px-2 text-[11px] font-semibold tracking-widest text-muted uppercase">{t("Vật phẩm", "Items")}</div>
            {!drops && <div className="px-2 py-3 text-xs text-muted">…</div>}
            {res.items.map((i) => (
              <Link key={i.id} to={`/items/${i.id}`} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/5">
                <Sprite kind="item" idx={i.icon} id={i.id} size={28} tier={itemTier(i.grade)} />
                <span className={`tier-${itemTier(i.grade)} truncate text-sm text-tier`}>{L(i)}</span>
              </Link>
            ))}
            {drops && !res.items.length && <div className="px-2 py-3 text-xs text-muted">—</div>}
          </div>
          <div>
            <div className="mb-1.5 px-2 text-[11px] font-semibold tracking-widest text-muted uppercase">{t("Quái / Boss", "Monsters")}</div>
            {!mons && <div className="px-2 py-3 text-xs text-muted">…</div>}
            {res.mobs.map((m) => (
              <Link key={m.npcId} to={`/monsters/${m.npcId}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5">
                <span className="truncate text-sm">{L(m)}</span>
                <span className="flex shrink-0 gap-1">
                  <Badge>Lv {m.lv}</Badge>
                  {m.grade >= 3 && <Badge tier={m.grade >= 5 ? 6 : 5}>{mobGradeName(m.grade, lang)}</Badge>}
                </span>
              </Link>
            ))}
            {mons && !res.mobs.length && <div className="px-2 py-3 text-xs text-muted">—</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const nav = useNav();
  const manifest = useManifest();
  const { t } = useLang();
  const c = manifest?.counts ?? {};

  return (
    <div>
      <section className="panel relative mb-8 overflow-visible p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div className="absolute -top-24 -right-24 size-72 rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 size-72 rounded-full bg-accent/10 blur-3xl" />
        </div>
        <div className="relative">
          <p className="text-xs font-semibold tracking-[0.25em] text-gold/80 uppercase">Lord Nine</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-wide text-gold-2 sm:text-5xl">L9 Codex</h1>
          <p className="mt-3 max-w-2xl text-sm text-muted sm:text-base">
            {t(
              "Tra cứu toàn diện: tỷ lệ rơi đồ, chỉ số quái/boss, kỹ năng, nghề ẩn, khắc ấn, thông thạo, thời trang, thú cưỡi, cổ vật & chiến tranh chiếm đóng.",
              "Full game database: drop rates, monster stats, skills, hidden classes, carving, mastery, avatars, mounts, artifacts & conquest war.",
            )}
          </p>
          <div className="mt-6 max-w-2xl">
            <QuickSearch />
          </div>
          {manifest && (
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {[
                [c.items, t("vật phẩm", "items")],
                [c.drops, t("dòng drop", "drop rows")],
                [c.statMobs, t("quái/boss", "monsters")],
                [c.skills, t("kỹ năng", "skills")],
              ].map(([n, l]) => (
                <span key={String(l)} className="text-muted">
                  <b className="font-semibold text-text tabular-nums">{Number(n).toLocaleString()}</b> {l}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {nav.map((g) => (
        <section key={g.group} className="mb-8">
          <h2 className="mb-3 text-xs font-semibold tracking-[0.2em] text-muted uppercase">{g.group}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {g.items.map((i) => (
              <Link key={i.to} to={i.to} className="panel group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-gold/40">
                <span className="grid size-11 place-items-center rounded-xl border border-line bg-bg/60 text-gold transition group-hover:border-gold/40">
                  <Icon d={i.icon} className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{i.label}</span>
                  {i.key && c[i.key] != null && <span className="text-xs text-muted tabular-nums">{c[i.key].toLocaleString()} {t("mục", "entries")}</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
