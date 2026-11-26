import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Chips, Empty, Loading, NumField, PageHeader, Pagination, ResultMeta, Row, SearchBox, Select, TableWrap, Toolbar } from "../components/ui";
import { useDataset } from "../data/store";
import { MOB_GRADE_IDS, mobGradeName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { fmt, fmtCompact, fmtDur, fmtRange, matcher } from "../lib/text";
import { usePaged, useUrlState } from "../lib/useUrlState";

const PAGE = 50;

export const mobTier = (g: number) => (g >= 5 ? 6 : g === 4 ? 5 : g === 3 ? 4 : g === 2 ? 3 : undefined);

export default function Monsters() {
  const { t, L, lang } = useLang();
  const db = useDataset("monsters");
  const navigate = useNavigate();
  const { state: s, set, setPage } = useUrlState({ q: "", grade: "", map: "", min: "", max: "", drops: "", sort: "lv", page: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const g = Number(s.grade), map = Number(s.map);
    const min = s.min ? Number(s.min) : -Infinity, max = s.max ? Number(s.max) : Infinity;
    const r = db.mobs.filter(
      (x) => (!g || x.grade === g) && (!map || x.maps.some((mm) => mm.id === map)) && x.lv >= min && x.lv <= max && (!s.drops || x.dropCnt > 0) && m(x.s),
    );
    const by: Record<string, (a: (typeof r)[0], b: (typeof r)[0]) => number> = {
      lv: (a, b) => a.lv - b.lv || a.npcId - b.npcId,
      lvd: (a, b) => b.lv - a.lv,
      hp: (a, b) => b.hp - a.hp,
      atk: (a, b) => b.atk - a.atk,
      exp: (a, b) => b.expMax - a.expMax,
      boss: (a, b) => b.grade - a.grade || a.lv - b.lv,
    };
    return r.sort(by[s.sort] ?? by.lv);
  }, [db, s.q, s.grade, s.map, s.min, s.max, s.drops, s.sort]);

  const p = usePaged(list, s.page, PAGE);

  return (
    <div>
      <PageHeader title={t("Quái / Boss", "Monsters / Bosses")} subtitle={t("Chỉ số chiến đấu, bản đồ, kỹ năng và bảng rơi đồ của từng quái.", "Combat stats, maps, skills and drop table for every monster.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên quái/boss, tên map hoặc ID…", "Monster name, map or ID…")} autoFocus />
          {db && (
            <Select
              label="Map"
              value={s.map}
              onChange={(map) => set({ map })}
              options={[{ value: "", label: t("Tất cả map", "All maps") }, ...db.maps.map((m) => ({ value: String(m.id), label: L(m) }))]}
            />
          )}
        </Row>
        <Row className="justify-between">
          <Chips value={s.grade} onChange={(grade) => set({ grade })} options={[{ value: "", label: t("Tất cả", "All") }, ...MOB_GRADE_IDS.map((g) => ({ value: String(g), label: mobGradeName(g, lang) }))]} />
          <Row>
            <NumField label="Lv" value={s.min} onChange={(min) => set({ min })} placeholder="0" />
            <NumField label="→" value={s.max} onChange={(max) => set({ max })} placeholder="999" />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={!!s.drops} onChange={(e) => set({ drops: e.target.checked ? "1" : "" })} className="accent-gold" />
              {t("Có drop", "Has drops")}
            </label>
            <Select
              value={s.sort}
              onChange={(sort) => set({ sort })}
              options={[
                { value: "lv", label: t("Level ↑", "Level ↑") },
                { value: "lvd", label: t("Level ↓", "Level ↓") },
                { value: "boss", label: t("Boss trước", "Bosses first") },
                { value: "hp", label: t("HP cao nhất", "Highest HP") },
                { value: "atk", label: t("ATK cao nhất", "Highest ATK") },
                { value: "exp", label: t("EXP cao nhất", "Highest EXP") },
              ]}
            />
          </Row>
        </Row>
      </Toolbar>

      {!db ? (
        <Loading />
      ) : !p.total ? (
        <Empty />
      ) : (
        <>
          <ResultMeta total={p.total} start={p.start} shown={p.slice.length} unit={t("quái/boss", "monsters")} />
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th className="num">Lv</th>
                  <th>{t("Tên", "Name")}</th>
                  <th>{t("Loại", "Grade")}</th>
                  <th className="num">HP</th>
                  <th className="num">ATK</th>
                  <th className="num hidden md:table-cell">DEF {t("(Cận/Xa/Phép)", "(M/R/Mag)")}</th>
                  <th className="num hidden sm:table-cell">EXP</th>
                  <th className="num hidden lg:table-cell">{t("Hồi sinh", "Respawn")}</th>
                  <th className="num">Drop</th>
                </tr>
              </thead>
              <tbody>
                {p.slice.map((m) => (
                  <tr key={m.npcId} onClick={() => navigate(`/monsters/${m.npcId}`)} className="cursor-pointer">
                    <td className="num text-muted">{m.lv}</td>
                    <td className="max-w-[320px]">
                      <div className="truncate font-medium">{L(m)}</div>
                      <div className="truncate text-xs text-muted">{m.maps.length ? m.maps.map((x) => L(x)).join(", ") : `#${m.npcId}`}</div>
                    </td>
                    <td>
                      <Badge tier={mobTier(m.grade)}>{mobGradeName(m.grade, lang)}</Badge>
                    </td>
                    <td className="num">{fmtCompact(m.hp)}</td>
                    <td className="num">{fmt(m.atk)}</td>
                    <td className="num hidden text-muted md:table-cell">
                      {m.mdef}/{m.rdef}/{m.magdef}
                    </td>
                    <td className="num hidden sm:table-cell">{fmtRange(m.expMin, m.expMax)}</td>
                    <td className="num hidden text-muted lg:table-cell">{fmtRange(m.respMin, m.respMax, fmtDur)}</td>
                    <td className="num">{m.dropCnt ? <span className="text-gold">{m.dropCnt}</span> : <span className="text-muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={p.page} pages={p.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
