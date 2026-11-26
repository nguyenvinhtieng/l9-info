import { useMemo, useState } from "react";
import { fmtHours, NumInput, QuickTargets, ResultCard } from "../components/calc";
import { Badge, Chips, cx, Loading, PageHeader, Section, StatList, TableWrap, Tabs } from "../components/ui";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { fmt, fmtCompact } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

export default function Weapons() {
  const { t, L, lang } = useLang();
  const db = useDataset("weapons");
  const { state: s, set } = useUrlState({ w: "", tab: "stats" });
  const [from, setFrom] = useState(1);
  const [pct, setPct] = useState(0);
  const [to, setTo] = useState(100);
  const [rate, setRate] = useState(0);
  const [lvView, setLvView] = useState(100);

  const weapon = db?.weapons.find((w) => String(w.id) === s.w) ?? db?.weapons[0];

  const calc = useMemo(() => {
    if (!db) return null;
    const lv = (n: number) => db.levels.find((l) => l.lv === n);
    const a = lv(from), b = lv(to);
    if (!a || !b || to <= from) return { need: 0, tp: 0, share: 0 };
    const total = db.levels[db.levels.length - 1].cum;
    const need = Math.max(0, b.cum - a.cum - (a.req * pct) / 100);
    return { need, tp: b.cumTp - a.cumTp, share: total ? (need / total) * 100 : 0, cumTp: b.cumTp };
  }, [db, from, to, pct]);

  if (!db || !weapon) return <Loading />;
  const statsAt = weapon.perLv[String(lvView)];

  return (
    <div>
      <PageHeader title={t("Thông thạo Vũ khí", "Weapon Mastery")} subtitle={t("Chỉ số tích luỹ theo cấp, cây đặc tính và máy tính EXP 1 → 100.", "Cumulative level stats, trait tree and EXP calculator 1 → 100.")} />
      <div className="mb-4">
        <Chips value={String(weapon.id)} onChange={(w) => set({ w })} options={db.weapons.map((w) => ({ value: String(w.id), label: L(w) }))} />
      </div>

      <div className="panel mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <NumInput label={t("Từ Lv", "From Lv")} value={from} min={1} max={99} onChange={setFrom} />
          <NumInput label={t("Hiện có (%)", "Current (%)")} value={pct} min={0} max={99.99} step={0.01} onChange={setPct} />
          <NumInput label={t("Mục tiêu Lv", "Target Lv")} value={to} min={2} max={100} onChange={setTo} />
          <NumInput label={t("EXP / giờ (tuỳ chọn)", "EXP / hour (optional)")} value={rate} min={0} onChange={setRate} />
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          {t("Mốc:", "Target:")} <QuickTargets values={[20, 40, 60, 80, 100]} current={to} onPick={setTo} />
        </div>
        {calc && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard label={t("EXP cần", "EXP needed")} value={fmtCompact(calc.need)} sub={fmt(Math.round(calc.need))} />
            <ResultCard label={t("Điểm đặc tính nhận", "Trait points gained")} value={`+${calc.tp}`} sub={calc.cumTp != null ? `${t("Tổng tại", "Total at")} Lv ${to}: ${calc.cumTp}` : undefined} />
            <ResultCard label={t("Tỷ lệ so với 1 → 100", "Share of 1 → 100")} value={`${calc.share.toFixed(2)}%`} />
            <ResultCard label={t("Thời gian dự kiến", "Estimated time")} value={rate > 0 ? fmtHours(calc.need / rate, lang) : "—"} sub={rate > 0 ? `${fmt(rate)} EXP/h` : t("Nhập EXP/giờ để ước tính", "Enter EXP/hour to estimate")} />
          </div>
        )}
      </div>

      <Tabs
        value={s.tab}
        onChange={(tab) => set({ tab })}
        tabs={[
          { value: "stats", label: t("Chỉ số theo cấp", "Level stats") },
          { value: "traits", label: t("Cây đặc tính", "Trait tree") },
          { value: "exp", label: t("Bảng EXP", "EXP table") },
        ]}
      />

      {s.tab === "stats" && (
        <div className="panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex flex-1 items-center gap-3 text-sm">
              <span className="text-muted">Lv</span>
              <input type="range" min={1} max={100} value={lvView} onChange={(e) => setLvView(Number(e.target.value))} className="flex-1 accent-[var(--color-gold)]" />
              <span className="w-10 text-right font-semibold text-gold-2 tabular-nums">{lvView}</span>
            </label>
          </div>
          <div className="mt-4">
            <StatList text={statsAt ? (lang === "vi" ? statsAt[0] : statsAt[1]) : ""} className="gap-1.5 [&>li]:px-2.5 [&>li]:py-1 [&>li]:text-sm" />
          </div>
          {weapon.extra.length > 0 && (
            <Section title={t("Mốc chỉ số bổ sung", "Bonus milestone stats")}>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {(weapon.extra as { lv: number; vi: string; en: string }[]).map((e, i) => (
                  <li key={i} className={cx("flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs", e.lv <= lvView ? "bg-gold/[0.07] text-text" : "bg-white/[0.02] text-muted")}>
                    <Badge>Lv {e.lv}</Badge>
                    {L(e)}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}

      {s.tab === "traits" && (
        <div className="grid gap-3 md:grid-cols-2">
          {weapon.traits.map((g) => (
            <div key={g.grpId} className="panel p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{L(g, "skill")}</span>
                <Badge>Lv {g.nodes[0]?.lv ?? "?"}</Badge>
              </div>
              <ul className="mt-3 space-y-1.5">
                {g.nodes.map((n) => (
                  <li key={n.id} className="flex items-start gap-2 text-xs">
                    <span className={cx("mt-px grid size-5 shrink-0 place-items-center rounded-md text-[10px] font-bold", n.pt >= 3 ? "bg-g5/15 text-g5" : n.pt === 2 ? "bg-g3/15 text-g3" : "bg-white/5 text-muted")}>{n.pt}</span>
                    <span>
                      <span className="text-text/90">{L(n)}</span>
                      {L(n, "st") && <span className="text-gold"> · {L(n, "st")}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {s.tab === "exp" && (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Lv</th>
                <th className="num">{t("EXP cần", "Req EXP")}</th>
                <th className="num">{t("Cộng dồn", "Cumulative")}</th>
                <th className="num">{t("Điểm ĐT", "Trait pts")}</th>
              </tr>
            </thead>
            <tbody>
              {db.levels.map((l) => (
                <tr key={l.lv} className={cx(l.lv >= from && l.lv < to && "bg-gold/[0.05]")}>
                  <td className="num">{l.lv}</td>
                  <td className="num">{fmt(l.req)}</td>
                  <td className="num text-muted">{fmt(l.cum)}</td>
                  <td className="num">{l.gainTp ? `+${l.gainTp} (${l.cumTp})` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
