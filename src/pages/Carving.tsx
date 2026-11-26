import { useMemo } from "react";
import { Badge, Chips, Empty, Loading, PageHeader, Pagination, ResultMeta, Row, SearchBox, Select, TableWrap, Tabs, Toolbar } from "../components/ui";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { usePaged, useUrlState } from "../lib/useUrlState";

const PAGE = 80;

function CarvingPool() {
  const { t, L } = useLang();
  const db = useDataset("carving");
  const { state: s, set, setPage } = useUrlState({ tab: "", q: "", type: "", slot: "", kind: "", tier: "", page: "" });

  const slots = useMemo(() => {
    if (!db) return [];
    const ty = Number(s.type);
    return [...new Set(db.rows.filter((r) => !ty || r.ctype === ty).map((r) => r.slotId))].sort((a, b) => a - b);
  }, [db, s.type]);

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const ty = Number(s.type), slot = Number(s.slot), tier = Number(s.tier);
    return db.rows.filter(
      (r) => (!ty || r.ctype === ty) && (!slot || r.slotId === slot) && (!tier || r.tier === tier) && (!s.kind || (s.kind === "skill" ? r.isSkill : !r.isSkill)) && m(r.s),
    );
  }, [db, s.q, s.type, s.slot, s.kind, s.tier]);
  const p = usePaged(list, s.page, PAGE);

  if (!db) return <Loading />;
  const typeName = (id: number) => L(db.types.find((x) => x.id === id));

  return (
    <>
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Chỉ số hoặc kỹ năng khắc ấn (vd: Tấn công, Terrenos)…", "Stat or hidden skill (e.g. Attack, Terrenos)…")} />
          <Select label={t("Ô", "Slot")} value={s.slot} onChange={(slot) => set({ slot })} options={[{ value: "", label: t("Tất cả", "All") }, ...slots.map((x) => ({ value: String(x), label: String(x) }))]} />
        </Row>
        <Row>
          <Chips value={s.type} onChange={(type) => set({ type, slot: "" })} options={[{ value: "", label: t("Cả 4 loại", "All 4 types") }, ...db.types.map((x) => ({ value: String(x.id), label: L(x) }))]} />
        </Row>
        <Row>
          <Chips
            value={s.kind}
            onChange={(kind) => set({ kind })}
            options={[
              { value: "", label: "Stat & Skill" },
              { value: "stat", label: t("Chỉ số", "Stats") },
              { value: "skill", label: t("Kỹ năng ẩn (1%)", "Hidden skills (1%)") },
            ]}
          />
          <Chips value={s.tier} onChange={(tier) => set({ tier })} options={[{ value: "", label: t("Mọi bậc", "All tiers") }, ...[1, 2, 3].map((x) => ({ value: String(x), label: `Tier ${x}` }))]} />
        </Row>
      </Toolbar>
      {!p.total ? (
        <Empty />
      ) : (
        <>
          <ResultMeta total={p.total} start={p.start} shown={p.slice.length} unit={t("dòng", "rows")} />
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Ô", "Slot")}</th>
                  <th>{t("Loại", "Type")}</th>
                  <th>{t("Chỉ số / Kỹ năng", "Stat / Skill")}</th>
                  <th className="num">{t("Giá trị", "Value")}</th>
                  <th className="num">Tier</th>
                  <th className="num">{t("TL nhóm", "Bundle %")}</th>
                </tr>
              </thead>
              <tbody>
                {p.slice.map((r, i) => (
                  <tr key={i}>
                    <td className="text-muted tabular-nums">{r.slotId}</td>
                    <td className="text-xs whitespace-nowrap text-muted">{typeName(r.ctype)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        {r.isSkill && <Badge tier={4}>Skill</Badge>}
                        <span className="font-medium">{L(r)}</span>
                      </div>
                      {L(r, "eff") && <div className="mt-0.5 text-xs text-muted">{L(r, "eff")}</div>}
                    </td>
                    <td className="num font-semibold text-gold-2">{r.val}</td>
                    <td className="num">{r.tier}</td>
                    <td className="num text-muted">{r.bProb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={p.page} pages={p.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}

const TILE: Record<number, [string, string]> = {
  1: ["Thường", "Normal"],
  2: ["Chỉ số", "Stat"],
  3: ["Cổng Lên", "Up Portal"],
  4: ["Cổng Xuống", "Down Portal"],
  5: ["Phúc Lành", "Bless"],
  6: ["Phần Thưởng", "Reward"],
};

function TabulaBoards() {
  const { t, L, lang } = useLang();
  const db = useDataset("tabula");
  const { state: s, set, setPage } = useUrlState({ tab: "", q: "", board: "", grp: "", tile: "", page: "" });

  const groups = useMemo(() => {
    if (!db) return [];
    const b = Number(s.board);
    return [...new Set(db.rows.filter((r) => !b || r.boardId === b).map((r) => r.grpId))].sort((a, c) => a - c);
  }, [db, s.board]);

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const b = Number(s.board), g = Number(s.grp), ty = Number(s.tile);
    return db.rows.filter((r) => (!b || r.boardId === b) && (!g || r.grpId === g) && (!ty || r.tSlot === ty) && m(r.s));
  }, [db, s.q, s.board, s.grp, s.tile]);
  const p = usePaged(list, s.page, PAGE);

  if (!db) return <Loading />;
  return (
    <>
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Chỉ số, phần thưởng hoặc set bonus…", "Stat, reward or set bonus…")} />
          <Select label="Pattern" value={s.grp} onChange={(grp) => set({ grp })} options={[{ value: "", label: t("Tất cả", "All") }, ...groups.map((x) => ({ value: String(x), label: String(x) }))]} />
        </Row>
        <Chips value={s.board} onChange={(board) => set({ board, grp: "" })} options={[{ value: "", label: t("Cả 3 bảng", "All 3 boards") }, ...db.boards.map((x) => ({ value: String(x.id), label: L(x) }))]} />
        <Chips value={s.tile} onChange={(tile) => set({ tile })} options={[{ value: "", label: t("Mọi loại ô", "All tiles") }, ...Object.entries(TILE).map(([k, v]) => ({ value: k, label: lang === "vi" ? v[0] : v[1] }))]} />
      </Toolbar>
      {!p.total ? (
        <Empty />
      ) : (
        <>
          <ResultMeta total={p.total} start={p.start} shown={p.slice.length} unit={t("ô", "tiles")} />
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Bảng", "Board")}</th>
                  <th className="num">Pattern</th>
                  <th className="num">{t("Ô #", "Tile #")}</th>
                  <th>{t("Loại", "Type")}</th>
                  <th>{t("Chỉ số / Phần thưởng", "Stat / Reward")}</th>
                  <th>Set bonus</th>
                </tr>
              </thead>
              <tbody>
                {p.slice.map((r) => (
                  <tr key={r.slotId}>
                    <td className="text-xs whitespace-nowrap text-muted">{L(db.boards.find((b) => b.id === r.boardId))}</td>
                    <td className="num text-muted">{r.grpId}</td>
                    <td className="num">{r.slotNum}</td>
                    <td>
                      <Badge tier={r.tSlot === 6 ? 5 : r.tSlot === 5 ? 2 : r.tSlot >= 3 ? 3 : undefined}>{TILE[r.tSlot]?.[lang === "vi" ? 0 : 1] ?? r.tSlot}</Badge>
                    </td>
                    <td>
                      {L(r, "st") && <div className="font-medium">{L(r, "st")}</div>}
                      {L(r, "rw") && <div className="text-xs text-gold">{L(r, "rw")}</div>}
                      {!L(r, "st") && !L(r, "rw") && <span className="text-muted">—</span>}
                    </td>
                    <td className="text-xs text-muted">{r.setNote || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={p.page} pages={p.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}

const CLEAR = { q: "", type: "", slot: "", kind: "", tier: "", board: "", grp: "", tile: "" };

export default function Carving() {
  const { t } = useLang();
  const { state: s, set } = useUrlState({ tab: "carving" });
  return (
    <div>
      <PageHeader title={t("Khắc Ấn & Tabula", "Carving & Tabula")} subtitle={t("Toàn bộ pool khắc ấn theo ô/bậc và các bảng Tabula.", "Full carving pools per slot/tier and every Tabula board.")} />
      <Tabs
        value={s.tab}
        onChange={(tab) => set({ tab, ...CLEAR })}
        tabs={[
          { value: "carving", label: t("Khắc Ấn", "Carving") },
          { value: "tabula", label: "Tabula" },
        ]}
      />
      {s.tab === "tabula" ? <TabulaBoards /> : <CarvingPool />}
    </div>
  );
}
