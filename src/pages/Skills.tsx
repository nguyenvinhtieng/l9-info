import { useMemo } from "react";
import { Badge, Chips, Drawer, Empty, Loading, PageHeader, Pagination, ResultMeta, Row, SearchBox, Section, Select, StatGrid, Toolbar } from "../components/ui";
import type { Skill } from "../data/decode";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { usePaged, useUrlState } from "../lib/useUrlState";

const PAGE = 40;
const sec = (n: number) => (n ? `${n}s` : "—");

function Effects({ text }: { text: string }) {
  if (!text) return null;
  return (
    <ul className="space-y-1">
      {text.split(" | ").map((e, i) => (
        <li key={i} className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs leading-relaxed text-text/90">
          {e}
        </li>
      ))}
    </ul>
  );
}

function SkillDetail({ s }: { s: Skill }) {
  const { t, L, lang } = useLang();
  return (
    <div>
      <div className="pr-10">
        <h2 className="text-xl font-bold">{L(s)}</h2>
        <p className="text-sm text-muted">{lang === "vi" ? s.en : s.vi}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>ID {s.sid}</Badge>
          {s.weapon.id > 0 && <Badge tier={3}>{L(s.weapon)}</Badge>}
          <Badge>{L(s, "tags")}</Badge>
          {s.dmgType && <Badge tier={5}>{s.dmgType}</Badge>}
        </div>
      </div>
      {L(s, "desc") && <p className="mt-4 text-sm leading-relaxed text-text/85">{L(s, "desc")}</p>}
      <Section title={t("Thông số", "Parameters")}>
        <StatGrid
          items={[
            [t("DMG thật (tổng)", "Real DMG (total)"), s.realTotal ? `${s.realTotal}%` : "—"],
            [t("Hệ số từng hit", "Per-hit multiplier"), s.realMulti || "—"],
            [t("ST cố định / True", "Flat / True"), s.realFlat || s.trueDmg ? `+${s.realFlat} / ${s.trueDmg}%` : "—"],
            ["Cooldown / GCD", `${sec(s.cd)} / ${sec(s.gcd)}`],
            [t("Thi triển", "Cast"), s.cast ? `${s.cast}s` : "Instant"],
            [t("Duy trì / Aura", "Duration / Aura"), `${sec(s.dur)} / ${s.aura ? `${s.aura}m` : "—"}`],
            [t("Tầm", "Range"), s.range ? `${s.range}m` : "—"],
            [t("Mục tiêu / Hit", "Targets / Hits"), `${s.targets || 1} / ${s.maxHit || s.realHits || 1}`],
            [t("Tiêu hao", "Cost"), s.costVal ? `${s.costVal} ${s.costType}` : "0"],
            [t("Chính xác / Chí mạng thêm", "Hit / Crit bonus"), `${s.hitBonus ? `+${s.hitBonus}%` : "—"} / ${s.criBonus ? `+${s.criBonus}%` : "—"}`],
          ]}
        />
      </Section>
      {s.conds && (
        <Section title={t("Điều kiện kích hoạt", "Trigger conditions")}>
          <p className="rounded-lg bg-white/[0.03] px-3 py-2 text-xs text-text/90">{s.conds}</p>
        </Section>
      )}
      {L(s, "eff") && (
        <Section title={t("Hiệu ứng ẩn / Buff & Debuff", "Hidden effects / Buffs & Debuffs")}>
          <Effects text={L(s, "eff")} />
        </Section>
      )}
    </div>
  );
}

export default function Skills() {
  const { t, L } = useLang();
  const db = useDataset("skills");
  const { state: s, set, setPage, openDetail, closeDetail } = useUrlState({ q: "", w: "", cat: "", sort: "id", page: "", id: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const cat = s.cat ? Number(s.cat) : null;
    const w = s.w === "" ? null : Number(s.w);
    const r = db.rows.filter((x) => (cat == null || x.cat === cat) && (w == null || x.weapon.id === w) && m(x.s));
    if (s.sort === "dmg") r.sort((a, b) => b.realTotal - a.realTotal || a.sid - b.sid);
    else if (s.sort === "cd") r.sort((a, b) => b.cd - a.cd);
    else if (s.sort === "cost") r.sort((a, b) => b.costVal - a.costVal);
    return r;
  }, [db, s.q, s.cat, s.w, s.sort]);

  const p = usePaged(list, s.page, PAGE);
  const open = s.id && db ? db.rows.find((x) => String(x.sid) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Kỹ năng", "Skills")} subtitle={t("Hệ số sát thương thật, cooldown, tầm, điều kiện & hiệu ứng ẩn.", "Real damage multipliers, cooldowns, range, conditions & hidden effects.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên skill, ID, hiệu ứng (vd: Choáng, Stun)…", "Skill name, ID or effect (e.g. Stun)…")} autoFocus />
          {db && (
            <Select
              label={t("Vũ khí", "Weapon")}
              value={s.w}
              onChange={(w) => set({ w })}
              options={[{ value: "", label: t("Tất cả", "All") }, ...db.weapons.map((w) => ({ value: String(w.id), label: L(w) }))]}
            />
          )}
        </Row>
        <Row className="justify-between">
          <Chips
            value={s.cat}
            onChange={(cat) => set({ cat })}
            options={[
              { value: "", label: t("Tất cả", "All") },
              { value: "1", label: t("Chủ động", "Active") },
              { value: "2", label: t("Bị động", "Passive") },
              { value: "-1", label: t("Hệ thống / Quái", "System / Mob") },
            ]}
          />
          <Select
            label={t("Sắp xếp", "Sort")}
            value={s.sort}
            onChange={(sort) => set({ sort })}
            options={[
              { value: "id", label: "ID ↑" },
              { value: "dmg", label: t("DMG thật cao nhất", "Highest real DMG") },
              { value: "cd", label: t("Cooldown dài nhất", "Longest cooldown") },
              { value: "cost", label: t("Tiêu hao cao nhất", "Highest cost") },
            ]}
          />
        </Row>
      </Toolbar>

      {!db ? (
        <Loading />
      ) : !p.total ? (
        <Empty />
      ) : (
        <>
          <ResultMeta total={p.total} start={p.start} shown={p.slice.length} unit={t("kỹ năng", "skills")} />
          <div className="grid gap-2 md:grid-cols-2">
            {p.slice.map((x) => (
              <button key={x.sid} onClick={() => openDetail(x.sid)} className="panel flex flex-col gap-2 p-3.5 text-left transition hover:border-gold/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{L(x)}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1 text-xs text-muted">
                      <span>#{x.sid}</span>
                      {x.weapon.id > 0 && <span>· {L(x.weapon)}</span>}
                      <span>· {L(x, "tags")}</span>
                    </div>
                  </div>
                  {x.realTotal > 0 && <span className="shrink-0 rounded-lg bg-gold/10 px-2 py-1 text-sm font-semibold text-gold-2 tabular-nums">{x.realTotal}%</span>}
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] text-muted">
                  {x.cd > 0 && <Badge>CD {x.cd}s</Badge>}
                  {x.cast > 0 && <Badge>Cast {x.cast}s</Badge>}
                  {x.range > 0 && <Badge>{x.range}m</Badge>}
                  {(x.targets > 1 || x.maxHit > 1) && (
                    <Badge>
                      {x.targets || 1}T · {x.maxHit || 1}H
                    </Badge>
                  )}
                  {x.costVal > 0 && (
                    <Badge>
                      {x.costVal} {x.costType}
                    </Badge>
                  )}
                </div>
                {L(x, "eff") && <p className="line-clamp-2 text-xs leading-relaxed text-muted">{L(x, "eff")}</p>}
              </button>
            ))}
          </div>
          <Pagination page={p.page} pages={p.pages} onPage={setPage} />
        </>
      )}
      <Drawer open={!!open} onClose={closeDetail}>
        {open && <SkillDetail s={open} />}
      </Drawer>
    </div>
  );
}
