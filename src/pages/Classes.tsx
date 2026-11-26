import { useMemo } from "react";
import { Badge, Chips, cx, Drawer, Empty, Loading, PageHeader, Row, SearchBox, Section, Toolbar } from "../components/ui";
import type { Job } from "../data/decode";
import { useDataset } from "../data/store";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const BASE_TAGS = [
  { id: 1, vi: "Chiến đấu", en: "Combat" },
  { id: 2, vi: "Trinh sát", en: "Recon" },
  { id: 3, vi: "Phép thuật", en: "Spell" },
  { id: 4, vi: "Phòng thủ", en: "Defense" },
  { id: 5, vi: "Tăng cường", en: "Enhance" },
  { id: 6, vi: "Hỗ trợ", en: "Support" },
  { id: 7, vi: "Sức sống", en: "Vitality" },
  { id: 8, vi: "Bản lĩnh", en: "Trick" },
];

function Milestones({ text }: { text: string }) {
  const steps = text.split(/\s*\|\|\s*/).filter(Boolean);
  return (
    <ol className="relative space-y-3 border-l border-line pl-5">
      {steps.map((st, i) => {
        const m = st.match(/^Lv\.(\d+):\s*(.*)$/);
        const lv = m?.[1], body = m?.[2] ?? st;
        return (
          <li key={i} className="relative">
            <span className="absolute top-1 -left-[25px] size-2.5 rounded-full border-2 border-gold bg-bg" />
            {lv && <div className="text-xs font-semibold text-gold">Lv {lv}</div>}
            <ul className="mt-1 space-y-1">
              {body.split(/\s\+\s(?=\[)/).map((p, j) => (
                <li key={j} className="text-xs leading-relaxed text-text/85">
                  {p}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

function JobDetail({ j }: { j: Job }) {
  const { t, L, lang } = useLang();
  return (
    <div>
      <div className="pr-10">
        <h2 className="text-xl font-bold">{L(j)}</h2>
        <p className="text-sm text-muted">{lang === "vi" ? j.en : j.vi}</p>
        <div className="mt-3 flex gap-1.5">
          <Badge>ID {j.id}</Badge>
          <Badge tier={j.hidden ? 5 : undefined}>{j.hidden ? t("Nghề Ẩn", "Hidden Job") : t("Thường", "Standard")}</Badge>
        </div>
      </div>
      {L(j, "desc") && <p className="mt-4 text-sm text-text/85">{L(j, "desc")}</p>}
      <Section title={t("Nhóm Tag / Năng lực mở khóa", "Tag groups / Unlock abilities")}>
        <div className="space-y-2">
          {j.tags.map((g) => (
            <div key={g.id} className="rounded-xl border border-line bg-bg/40 p-3">
              <div className="flex items-center justify-between text-sm font-medium">
                {L(g)} <Badge>Lv {g.lv}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">{L(g, "abil")}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title={t("Kỹ năng & mốc cấp (Lv 1 → 800)", "Skills & level milestones (Lv 1 → 800)")}>
        <Milestones text={L(j, "ms")} />
      </Section>
    </div>
  );
}

export default function Classes() {
  const { t, L } = useLang();
  const db = useDataset("jobs");
  const { state: s, set, openDetail, closeDetail } = useUrlState({ q: "", kind: "", tags: "", id: "" });
  const selected = useMemo(() => s.tags.split(",").filter(Boolean).map(Number), [s.tags]);

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    return db.filter(
      (j) =>
        (!s.kind || (s.kind === "hidden" ? j.hidden : !j.hidden)) &&
        (!selected.length || (!j.hidden && selected.every((id) => j.tags.some((g) => g.id === id)))) &&
        m(j.s),
    );
  }, [db, s.q, s.kind, selected]);

  const toggleTag = (id: number) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : selected.length >= 3 ? selected : [...selected, id];
    set({ tags: next.join(",") });
  };

  const open = s.id && db ? db.find((j) => String(j.id) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Nghề & Tag ẩn", "Classes & Hidden Tags")} subtitle={t("Chọn 1–3 nhóm Tag để tìm nghề tương ứng. 8 nghề ẩn mở ở Lv 160.", "Pick 1–3 tag groups to find matching classes. 8 hidden jobs unlock at Lv 160.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên nghề, năng lực, skill…", "Class, ability or skill name…")} autoFocus />
          <Chips
            value={s.kind}
            onChange={(kind) => set({ kind })}
            options={[
              { value: "", label: t("Tất cả", "All") },
              { value: "normal", label: t("Thường", "Standard") },
              { value: "hidden", label: t("Nghề ẩn", "Hidden") },
            ]}
          />
        </Row>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted">{t("Ma trận Tag:", "Tag matrix:")}</span>
          {BASE_TAGS.map((g) => {
            const on = selected.includes(g.id);
            return (
              <button
                key={g.id}
                onClick={() => toggleTag(g.id)}
                className={cx("h-8 rounded-full border px-3 text-xs font-medium transition", on ? "border-accent/70 bg-accent/15 text-[#b8c6ff]" : "border-line text-muted hover:text-text")}
              >
                {L(g)}
              </button>
            );
          })}
          {selected.length > 0 && (
            <button onClick={() => set({ tags: "" })} className="ml-1 text-xs text-muted underline hover:text-text">
              {t("Xóa", "Clear")}
            </button>
          )}
        </div>
      </Toolbar>

      {!db ? (
        <Loading />
      ) : !list.length ? (
        <Empty />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((j) => (
            <button key={j.id} onClick={() => openDetail(j.id)} className={cx("panel p-4 text-left transition hover:border-gold/40", j.hidden && "border-g5/30")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className={cx("font-semibold", j.hidden && "tier-5 text-tier")}>{L(j)}</div>
                  <div className="text-xs text-muted">#{j.id}</div>
                </div>
                {j.hidden && <Badge tier={5}>{t("Nghề Ẩn", "Hidden")}</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {j.tags.map((g) => (
                  <span key={g.id} className={cx("rounded-md px-1.5 py-0.5 text-[11px]", selected.includes(g.id) ? "bg-accent/20 text-[#b8c6ff]" : "bg-white/5 text-muted")}>
                    {j.hidden ? L(g, "abil") : L(g)}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}
      <Drawer open={!!open} onClose={closeDetail} wide>
        {open && <JobDetail j={open} />}
      </Drawer>
    </div>
  );
}
