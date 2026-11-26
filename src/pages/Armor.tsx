import { useMemo, useState } from "react";
import { fmtHours, NumInput, QuickTargets, ResultCard } from "../components/calc";
import { Badge, Chips, cx, Loading, PageHeader, TableWrap, Tabs } from "../components/ui";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { fmt } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

export default function Armor() {
  const { t, L, lang } = useLang();
  const db = useDataset("armor");
  const { state: s, set } = useUrlState({ a: "", tab: "set" });
  const [from, setFrom] = useState(1);
  const [pct, setPct] = useState(0);
  const [to, setTo] = useState(100);
  const [pieces, setPieces] = useState(5);
  const [bonus, setBonus] = useState(0);
  const [hps, setHps] = useState(1);

  const armor = db?.armors.find((a) => String(a.id) === s.a) ?? db?.armors[0];

  const calc = useMemo(() => {
    if (!db || to <= from) return null;
    const a = db.levels.find((l) => l.lv === from), b = db.levels.find((l) => l.lv === to);
    if (!a || !b) return null;
    const need = Math.max(0, b.cum - a.cum - (a.req * pct) / 100);
    const perProc = a.expProc * (1 + bonus / 100);
    const procs = Math.ceil(need / perProc);
    const chance = a.rate10000 / 10000;
    const hits = Math.ceil(procs / chance);
    const blockedAt = db.levels.find((l) => l.lv >= from && l.lv < to && l.minPc > pieces);
    return { need, perProc, procs, hits, chance, blockedAt };
  }, [db, from, to, pct, bonus, pieces]);

  if (!db || !armor) return <Loading />;
  const effects = db.effects.get(armor.id) ?? [];

  return (
    <div>
      <PageHeader
        title={t("Thông thạo Giáp", "Armor Mastery")}
        subtitle={t(
          "Bị đánh trúng khi mặc đủ số mảnh cùng loại sẽ có 5% tỷ lệ nhận +2 EXP gốc (Lv 1–20: ≥1 · 21–40: ≥2 · 41–60: ≥3 · 61–80: ≥4 · 81–100: 5 mảnh).",
          "When hit while wearing enough same-type pieces you get a 5% chance for +2 base EXP (Lv 1–20: ≥1 · 21–40: ≥2 · 41–60: ≥3 · 61–80: ≥4 · 81–100: 5 pcs).",
        )}
      />
      <div className="mb-4">
        <Chips value={String(armor.id)} onChange={(a) => set({ a })} options={db.armors.map((a) => ({ value: String(a.id), label: L(a) }))} />
        <p className="mt-2 text-xs text-muted">{L(armor, "sub")}</p>
      </div>

      <div className="panel mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <NumInput label={t("Từ Lv", "From Lv")} value={from} min={1} max={99} onChange={setFrom} />
          <NumInput label={t("Hiện có (%)", "Current (%)")} value={pct} min={0} max={99.99} step={0.01} onChange={setPct} />
          <NumInput label={t("Mục tiêu Lv", "Target Lv")} value={to} min={2} max={100} onChange={setTo} />
          <NumInput label={t("Số mảnh", "Pieces")} value={pieces} min={1} max={5} onChange={setPieces} />
          <NumInput label={t("Bonus EXP (%)", "EXP bonus (%)")} value={bonus} min={0} onChange={setBonus} />
          <NumInput label={t("Đòn / giây", "Hits / sec")} value={hps} min={0.1} step={0.1} onChange={setHps} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          {t("Mốc:", "Target:")} <QuickTargets values={[20, 40, 60, 80, 100]} current={to} onPick={setTo} />
          <span className="ml-3">Buff:</span>
          {[0, 50, 100, 130, 200, 300].map((b) => (
            <button key={b} onClick={() => setBonus(b)} className={cx("h-7 rounded-md border px-2 tabular-nums", bonus === b ? "border-gold/60 bg-gold/15 text-gold-2" : "border-line hover:text-text")}>
              +{b}%
            </button>
          ))}
        </div>
        {calc?.blockedAt && (
          <p className="mt-3 rounded-lg border border-g6/40 bg-g6/10 px-3 py-2 text-xs text-g6">
            {t(
              `Lv ${calc.blockedAt.lv} cần tối thiểu ${calc.blockedAt.minPc} mảnh cùng loại (đang chọn ${pieces}) — giáp sẽ không nhận EXP từ mốc này!`,
              `Lv ${calc.blockedAt.lv} requires at least ${calc.blockedAt.minPc} same-type pieces (${pieces} selected) — no EXP from that point!`,
            )}
          </p>
        )}
        {calc && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard label={t("EXP cần", "EXP needed")} value={fmt(Math.round(calc.need))} sub={`Lv ${from} → ${to}`} />
            <ResultCard label={t("Lần nổ", "Procs needed")} value={fmt(calc.procs)} sub={`+${calc.perProc.toFixed(2)} EXP / ${t("lần", "proc")}`} />
            <ResultCard label={t("Đòn cần tank", "Hits to tank")} value={fmt(calc.hits)} sub={`${(calc.chance * 100).toFixed(0)}% / ${t("đòn", "hit")}`} />
            <ResultCard label={t("Thời gian AFK", "AFK time")} value={fmtHours(calc.hits / hps / 3600, lang)} sub={`${hps} ${t("đòn/giây", "hits/sec")}`} accent={calc.blockedAt ? "warn" : undefined} />
          </div>
        )}
      </div>

      <Tabs
        value={s.tab}
        onChange={(tab) => set({ tab })}
        tabs={[
          { value: "set", label: t("Hiệu ứng bộ", "Set effects") },
          { value: "exp", label: t("Bảng EXP", "EXP table") },
          { value: "buff", label: t("Nguồn buff EXP", "EXP buffs") },
        ]}
      />

      {s.tab === "set" && (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t("Mốc Lv", "Tier Lv")}</th>
                <th>{t("Chỉ số", "Stat")}</th>
                {[1, 2, 3, 4, 5].map((n) => (
                  <th key={n} className={cx("num", n === pieces && "text-gold-2")}>
                    {n} {t("món", n > 1 ? "pcs" : "pc")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {effects.map((e, i) => (
                <tr key={i}>
                  <td>
                    <Badge>Lv {e.milestone}</Badge>
                    {L(e, "set") && <div className="mt-1 text-xs text-muted">{L(e, "set")}</div>}
                  </td>
                  <td className="font-medium">{L(e, "stat")}</td>
                  {e.vals.map((v, j) => (
                    <td key={j} className={cx("num", j + 1 === pieces ? "font-semibold text-gold-2" : "text-muted")}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      {s.tab === "exp" && (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Lv</th>
                <th className="num">{t("EXP cần", "Req EXP")}</th>
                <th className="num">{t("Cộng dồn", "Cumulative")}</th>
                <th className="num">{t("Tối thiểu", "Min pcs")}</th>
                <th className="num">{t("Lần nổ", "Procs")}</th>
              </tr>
            </thead>
            <tbody>
              {db.levels.map((l) => (
                <tr key={l.lv} className={cx(l.lv >= from && l.lv < to && "bg-gold/[0.05]")}>
                  <td className="num">{l.lv}</td>
                  <td className="num">{fmt(l.req)}</td>
                  <td className="num text-muted">{fmt(l.cum)}</td>
                  <td className={cx("num", l.minPc > pieces && "text-g6")}>{l.minPc}</td>
                  <td className="num text-muted">{fmt(Math.ceil(l.req / l.expProc))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      {s.tab === "buff" && (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("Buff / Trang bị", "Buff / Item")}</th>
                <th className="num">{t("Giá trị", "Bonus")}</th>
                <th>{t("Ghi chú", "Note")}</th>
              </tr>
            </thead>
            <tbody>
              {db.buffs.map((b) => (
                <tr key={b.id}>
                  <td className="text-xs text-muted">{b.id}</td>
                  <td className="font-medium">{L(b)}</td>
                  <td className="num font-semibold text-gold-2">+{b.pct}%</td>
                  <td className="text-xs text-muted">{L(b, "note")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
