import { useMemo } from "react";
import { Badge, Chips, cx, Drawer, Empty, Loading, PageHeader, Row, SearchBox, Section, Select, TableWrap, Toolbar } from "../components/ui";
import type { StatDef, StatsDB } from "../data/decode";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const CATS: Record<number, [string, string]> = {
  1: ["Tấn công", "Attack"],
  2: ["Phòng thủ", "Defense"],
  3: ["Tài nguyên", "Resource"],
  4: ["PvP", "PvP"],
  5: ["PvE", "PvE"],
  6: ["Khác / Hiệu ứng", "Other / Status"],
  7: ["ST Thuộc tính", "Element DMG"],
};
const UNITS: Record<number, [string, string]> = { 0: ["điểm", "pt"], 1: ["%", "%"], 2: ["m", "m"], 3: ["giây", "s"] };

function StatDetail({ s, db }: { s: StatDef; db: StatsDB }) {
  const { t, L, lang } = useLang();
  return (
    <div>
      <div className="pr-10">
        <h2 className="text-xl font-bold">{L(s)}</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge>ID {s.id}</Badge>
          <Badge>{CATS[s.cat]?.[lang === "vi" ? 0 : 1]}</Badge>
          <Badge>{UNITS[s.unit]?.[lang === "vi" ? 0 : 1]}</Badge>
          {s.visible && <Badge tier={3}>{t("Hiện trong UI", "Visible in UI")}</Badge>}
        </div>
      </div>
      {L(s, "desc") && <p className="mt-4 text-sm leading-relaxed text-text/85">{L(s, "desc")}</p>}
      {L(s, "inc") && <p className="mt-2 text-xs text-muted">{L(s, "inc")}</p>}
      <Section title={t("Lực chiến theo vũ khí", "Combat Power by weapon")}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t("Vũ khí", "Weapon")}</th>
                <th className="num">{t("LC / +1", "CP / +1")}</th>
                <th className="num">{t("Tỷ lệ", "Rate")}</th>
              </tr>
            </thead>
            <tbody>
              {db.weapons.map((w, i) => (
                <tr key={w.key}>
                  <td>{L(w)}</td>
                  <td className="num font-semibold text-gold-2">{s.cpByWep[i] ?? 0}</td>
                  <td className="num text-muted">{s.rateByWep[i] != null ? `${s.rateByWep[i]}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Section>
      <Section title="Min / Max">
        <p className="text-sm">
          {s.minCap || "—"} / {s.maxCap || "—"}
        </p>
        {s.formula && s.formula !== "0" && <p className="mt-1 font-mono text-xs text-muted">{s.formula}</p>}
      </Section>
    </div>
  );
}

export default function Stats() {
  const { t, L, lang } = useLang();
  const db = useDataset("stats");
  const { state: s, set, openDetail, closeDetail } = useUrlState({ q: "", w: "0", cat: "", cp: "", sort: "id", id: "" });
  const wi = Number(s.w) || 0;

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const cat = Number(s.cat);
    const r = db.rows.filter(
      (x) =>
        (!cat || x.cat === cat) &&
        (!s.cp || (s.cp === "pos" ? (x.cpByWep[wi] ?? 0) > 0 : s.cp === "zero" ? !(x.cpByWep[wi] ?? 0) : x.visible)) &&
        m(x.s),
    );
    if (s.sort === "cp") r.sort((a, b) => (b.cpByWep[wi] ?? 0) - (a.cpByWep[wi] ?? 0));
    else if (s.sort === "order") r.sort((a, b) => a.cat - b.cat || a.order - b.order);
    return r;
  }, [db, s.q, s.cat, s.cp, s.sort, wi]);

  const open = s.id && db ? db.rows.find((x) => String(x.id) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Chỉ số & Lực chiến", "Stats & Combat Power")} subtitle={t("Lực chiến = Giá trị × hệ số vũ khí. Chọn vũ khí đang cầm để xem LC của từng chỉ số.", "CP = value × weapon multiplier. Pick your weapon to see CP per stat.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên chỉ số (vd: Tấn công, DEX, Xuyên Khiên)…", "Stat name (e.g. Attack, DEX)…")} autoFocus />
          {db && <Select label={t("Vũ khí", "Weapon")} value={s.w} onChange={(w) => set({ w })} options={db.weapons.map((w, i) => ({ value: String(i), label: L(w) }))} />}
          <Select
            label={t("Sắp xếp", "Sort")}
            value={s.sort}
            onChange={(sort) => set({ sort })}
            options={[
              { value: "id", label: "ID ↑" },
              { value: "cp", label: t("LC cao → thấp", "CP high → low") },
              { value: "order", label: t("Thứ tự UI game", "In-game order") },
            ]}
          />
        </Row>
        <Row className="justify-between">
          <Chips value={s.cat} onChange={(cat) => set({ cat })} options={[{ value: "", label: t("Tất cả", "All") }, ...Object.entries(CATS).map(([k, v]) => ({ value: k, label: lang === "vi" ? v[0] : v[1] }))]} />
          <Chips
            value={s.cp}
            onChange={(cp) => set({ cp })}
            options={[
              { value: "", label: t("Mọi LC", "Any CP") },
              { value: "pos", label: t("Có LC", "Has CP") },
              { value: "zero", label: "0 CP" },
              { value: "ui", label: t("Hiện trong UI", "UI visible") },
            ]}
          />
        </Row>
      </Toolbar>

      {!db ? (
        <Loading />
      ) : !list.length ? (
        <Empty />
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">ID</th>
                <th>{t("Nhóm", "Category")}</th>
                <th>{t("Chỉ số", "Stat")}</th>
                <th className="num">{t("LC / +1", "CP / +1")}</th>
                <th className="num hidden sm:table-cell">Min / Max</th>
                <th className="hidden lg:table-cell">{t("Tóm tắt", "Summary")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => {
                const cp = x.cpByWep[wi] ?? 0;
                return (
                  <tr key={x.id} onClick={() => openDetail(x.id)} className="cursor-pointer">
                    <td className="num text-muted">{x.id}</td>
                    <td className="text-xs whitespace-nowrap text-muted">{CATS[x.cat]?.[lang === "vi" ? 0 : 1]}</td>
                    <td className="font-medium">{L(x)}</td>
                    <td className={cx("num font-semibold", cp > 0 ? "text-gold-2" : "text-muted")}>{cp || "—"}</td>
                    <td className="num hidden text-muted sm:table-cell">
                      {x.minCap || "—"} / {x.maxCap || "—"}
                    </td>
                    <td className="hidden max-w-md truncate text-xs text-muted lg:table-cell">{L(x, "desc")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Drawer open={!!open && !!db} onClose={closeDetail}>
        {open && db && <StatDetail s={open} db={db} />}
      </Drawer>
    </div>
  );
}
