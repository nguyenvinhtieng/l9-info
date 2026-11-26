import { useMemo, useState } from "react";
import { NumInput, QuickTargets, ResultCard } from "../components/calc";
import { Chips, cx, Loading, PageHeader, TableWrap } from "../components/ui";
import type { Relic } from "../data/decode";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { fmt } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const costBetween = (r: Relic, from: number, to: number) => r.levels.filter((l) => l.lv > from && l.lv <= to).reduce((s, l) => s + l.cost, 0);

export default function Relics() {
  const { t, L } = useLang();
  const db = useDataset("relic");
  const { state: s, set } = useUrlState({ r: "" });
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(100);
  const [ancient, setAncient] = useState(0);
  const [temporal, setTemporal] = useState(0);

  const relic = db?.find((r) => String(r.id) === s.r) ?? db?.[0];

  const calc = useMemo(() => {
    if (!db || !relic) return null;
    const need = costBetween(relic, from, to);
    const useA = Math.min(ancient, need), useT = Math.min(temporal, need - useA);
    const diff = ancient + temporal - need;
    const all4 = db.reduce((sum, r) => sum + costBetween(r, from, to), 0);
    return { need, useA, useT, diff, all4 };
  }, [db, relic, from, to, ancient, temporal]);

  if (!db || !relic || !calc) return <Loading />;

  return (
    <div>
      <PageHeader
        title={t("Thánh vật", "Relics")}
        subtitle={t(
          "Kích hoạt xong Thánh vật ở sẵn Lv 1. Nâng cấp dùng Mảnh Cổ Vật Cổ Đại trước, Mảnh Thời Gian bù phần thiếu (1:1).",
          "Relics start at Lv 1 on activation. Upgrades consume Ancient Relic Pieces first, then Temporal Pieces (1:1).",
        )}
      />
      <div className="mb-4">
        <Chips value={String(relic.id)} onChange={(r) => set({ r })} options={db.map((r) => ({ value: String(r.id), label: L(r) }))} />
      </div>

      <div className="panel mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <NumInput label={t("Từ Lv", "From Lv")} value={from} min={1} max={99} onChange={setFrom} />
          <NumInput label={t("Mục tiêu Lv", "Target Lv")} value={to} min={2} max={100} onChange={setTo} />
          <NumInput label={t("Mảnh Cổ Vật đang có", "Ancient pieces owned")} value={ancient} min={0} onChange={setAncient} />
          <NumInput label={t("Mảnh Thời Gian đang có", "Temporal pieces owned")} value={temporal} min={0} onChange={setTemporal} />
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          {t("Mốc:", "Target:")} <QuickTargets values={[10, 20, 30, 50, 70, 100]} current={to} onPick={setTo} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ResultCard label={t("Mảnh cần", "Pieces needed")} value={fmt(calc.need)} sub={`Lv ${from} → ${to} · ${L(relic)}`} />
          <ResultCard label={t("Dùng từ kho", "Used from inventory")} value={fmt(calc.useA + calc.useT)} sub={`${fmt(calc.useA)} ${t("Cổ Vật", "Ancient")} · ${fmt(calc.useT)} ${t("Thời Gian", "Temporal")}`} />
          <ResultCard label={calc.diff < 0 ? t("Còn thiếu", "Shortfall") : t("Đủ (dư)", "Surplus")} value={fmt(Math.abs(calc.diff))} accent={calc.diff < 0 ? "warn" : "ok"} />
          <ResultCard label={t("Cả 4 Thánh vật", "All 4 relics")} value={fmt(calc.all4)} sub={`Lv ${from} → ${to}`} />
        </div>
      </div>

      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th className="num">Lv</th>
              <th className="num">{t("Mảnh cần", "Pieces")}</th>
              <th className="num">{t("Bấm 1 lần", "Per click")}</th>
              <th className="num">{t("Cộng dồn", "Cumulative")}</th>
            </tr>
          </thead>
          <tbody>
            {relic.levels.map((l) => (
              <tr key={l.lv} className={cx(l.lv > from && l.lv <= to && "bg-gold/[0.05]")}>
                <td className="num">{l.lv}</td>
                <td className="num">{l.lv === 1 ? t("Kích hoạt", "Activate") : fmt(l.cost)}</td>
                <td className="num text-muted">{l.once ? fmt(l.once) : "—"}</td>
                <td className="num text-muted">{fmt(l.cum)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </div>
  );
}
