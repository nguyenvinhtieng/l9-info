import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { BackButton, Badge, Chips, Empty, Loading, Row, Select, Sprite, TableWrap, TierBadge, Toolbar } from "../components/ui";
import { useDataset } from "../data/store";
import { itemTier, MOB_GRADE_IDS, mobGradeName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { useUrlState } from "../lib/useUrlState";

export default function ItemDetail() {
  const { id } = useParams();
  const { t, L, lang } = useLang();
  const db = useDataset("drops");
  const { state: s, set } = useUrlState({ mg: "", sort: "rate" });

  const item = db?.itemById.get(Number(id));
  const rows = useMemo(() => {
    const all = (item && db?.byItem.get(item.id)) || [];
    const g = Number(s.mg);
    const r = all.filter((d) => !g || d.mob.grade === g);
    if (s.sort === "lv") r.sort((a, b) => a.mob.lv - b.mob.lv);
    else if (s.sort === "lvd") r.sort((a, b) => b.mob.lv - a.mob.lv);
    else r.sort((a, b) => b.rate - a.rate);
    return r;
  }, [db, item, s.mg, s.sort]);

  if (!db) return <Loading />;
  if (!item) return <Empty>{t("Không tìm thấy vật phẩm", "Item not found")} #{id}</Empty>;
  if (String(item.id) !== id) return <Navigate to={`/items/${item.id}`} replace />;
  const tier = itemTier(item.grade);
  const total = db.byItem.get(item.id)?.length ?? 0;

  return (
    <div>
      <BackButton to="/items" label={t("Vật phẩm", "Items")} />
      <div className={`tier-${tier} tier-card mb-4 flex flex-wrap items-center gap-4 p-5`}>
        <Sprite kind="item" idx={item.icon} id={item.id} size={72} tier={tier} className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <h1 className={`tier-${tier} text-2xl font-bold text-tier`}>{L(item)}</h1>
          <p className="text-sm text-muted">{lang === "vi" ? item.en : item.vi}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <TierBadge tier={tier} />
            {item.bound && <Badge>{t("Khóa", "Bound")}</Badge>}
            <Badge>ID {item.id}</Badge>
            <Badge>
              {total} {t("nguồn rơi", "drop sources")}
            </Badge>
          </div>
          {item.aliases.length > 0 && (
            <p className="mt-2 text-xs text-muted">
              {t("Cùng vật phẩm với ID", "Same item as IDs")}: {item.aliases.join(", ")}
            </p>
          )}
        </div>
      </div>

      <Toolbar>
        <Row className="justify-between">
          <Chips value={s.mg} onChange={(mg) => set({ mg })} options={[{ value: "", label: t("Tất cả", "All") }, ...MOB_GRADE_IDS.map((g) => ({ value: String(g), label: mobGradeName(g, lang) }))]} />
          <Select
            label={t("Sắp xếp", "Sort")}
            value={s.sort}
            onChange={(sort) => set({ sort })}
            options={[
              { value: "rate", label: t("Tỷ lệ cao → thấp", "Rate high → low") },
              { value: "lv", label: t("Level tăng dần", "Level ascending") },
              { value: "lvd", label: t("Level giảm dần", "Level descending") },
            ]}
          />
        </Row>
      </Toolbar>

      {!rows.length ? (
        <Empty>{t("Vật phẩm này không rơi từ quái nào (hoặc không khớp bộ lọc).", "No monster drops this item (or none match the filter).")}</Empty>
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Lv</th>
                <th>{t("Quái / Boss", "Monster / Boss")}</th>
                <th>{t("Loại", "Grade")}</th>
                <th className="num">{t("Số lượng", "Qty")}</th>
                <th className="num">{t("Tỷ lệ", "Rate")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d, i) => (
                <tr key={i}>
                  <td className="num text-muted">{d.mob.lv}</td>
                  <td>
                    <Link to={`/monsters/${d.mob.npcId}`} className="font-medium hover:text-gold-2">
                      {L(d.mob)}
                    </Link>
                    <div className="text-xs text-muted">#{d.mob.npcId}</div>
                  </td>
                  <td>
                    <Badge tier={d.mob.grade >= 5 ? 6 : d.mob.grade >= 3 ? 5 : undefined}>{mobGradeName(d.mob.grade, lang)}</Badge>
                  </td>
                  <td className="num">{d.qty}</td>
                  <td className="num">
                    <RateBar rate={d.rate} label={d.rateStr} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}

export function RateBar({ rate, label }: { rate: number; label: string }) {
  const w = rate <= 0 ? 0 : Math.max(2, Math.min(100, rate));
  return (
    <div className="ml-auto flex w-32 flex-col items-end gap-1">
      <span className="font-semibold text-gold-2 tabular-nums">{label}</span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-white/5">
        <span className="block h-full rounded-full bg-gradient-to-r from-gold/50 to-gold" style={{ width: `${w}%` }} />
      </span>
    </div>
  );
}
