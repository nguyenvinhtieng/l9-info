import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Badge, Chips, Empty, Loading, PageHeader, Pagination, ResultMeta, Row, SearchBox, Select, Sprite, Toolbar } from "../components/ui";
import { useDataset } from "../data/store";
import { ITEM_GRADES, itemTier, tierName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { usePaged, useUrlState } from "../lib/useUrlState";

const PAGE = 60;

export default function Items() {
  const { t, L, lang } = useLang();
  const db = useDataset("drops");
  const { state: s, set, setPage } = useUrlState({ q: "", grade: "", sort: "grade", page: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const g = s.grade ? Number(s.grade) : 0;
    const rows = db.items
      .filter((i) => (!g || i.grade === g) && m(i.s))
      .map((item) => {
        const drops = db.byItem.get(item.id) ?? [];
        return { item, sources: drops.length, best: drops[0]?.rate ?? 0, bestStr: drops[0]?.rateStr ?? "" };
      });
    const name = (x: (typeof rows)[number]) => L(x.item);
    if (s.sort === "grade") rows.sort((a, b) => b.item.grade - a.item.grade || name(a).localeCompare(name(b)));
    else if (s.sort === "name") rows.sort((a, b) => name(a).localeCompare(name(b)));
    else if (s.sort === "sources") rows.sort((a, b) => b.sources - a.sources);
    else if (s.sort === "rate") rows.sort((a, b) => b.best - a.best);
    return rows;
  }, [db, s.q, s.grade, s.sort, L]);

  const p = usePaged(list, s.page, PAGE);

  return (
    <div>
      <PageHeader title={t("Vật phẩm & Tỷ lệ rơi", "Items & Drop Rates")} subtitle={t("Chọn vật phẩm để xem tất cả quái/boss rơi ra và tỷ lệ chính xác.", "Pick an item to see every monster that drops it and the exact rate.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên vật phẩm (có/không dấu, VI/EN) hoặc ID…", "Item name (VI/EN) or ID…")} autoFocus />
          <Select
            label={t("Sắp xếp", "Sort")}
            value={s.sort}
            onChange={(sort) => set({ sort })}
            options={[
              { value: "grade", label: t("Phẩm cấp cao → thấp", "Grade high → low") },
              { value: "name", label: t("Tên A → Z", "Name A → Z") },
              { value: "sources", label: t("Nhiều nguồn rơi nhất", "Most drop sources") },
              { value: "rate", label: t("Tỷ lệ rơi cao nhất", "Highest drop rate") },
            ]}
          />
        </Row>
        <Chips
          value={s.grade}
          onChange={(grade) => set({ grade })}
          options={[{ value: "", label: t("Tất cả", "All") }, ...ITEM_GRADES.map((g) => ({ value: String(g), label: tierName(itemTier(g), lang), tier: itemTier(g) }))]}
        />
      </Toolbar>

      {!db ? (
        <Loading />
      ) : !p.total ? (
        <Empty />
      ) : (
        <>
          <ResultMeta total={p.total} start={p.start} shown={p.slice.length} unit={t("vật phẩm", "items")} />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {p.slice.map(({ item, sources, bestStr }) => {
              const tier = itemTier(item.grade);
              return (
                <Link key={item.id} to={`/items/${item.id}`} className={`tier-${tier} tier-card group flex items-center gap-3 p-3 transition hover:-translate-y-px hover:border-[color-mix(in_oklab,var(--tier)_60%,transparent)]`}>
                  <Sprite kind="item" idx={item.icon} id={item.id} size={44} tier={tier} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-tier">{L(item)}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <span className="tabular-nums">#{item.id}</span>
                      {item.bound && <Badge>{t("Khóa", "Bound")}</Badge>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <div className="font-semibold text-text tabular-nums">{sources}</div>
                    <div className="text-muted">{t("nguồn", "sources")}</div>
                    {bestStr && <div className="mt-0.5 text-gold tabular-nums">{bestStr}</div>}
                  </div>
                </Link>
              );
            })}
          </div>
          <Pagination page={p.page} pages={p.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
