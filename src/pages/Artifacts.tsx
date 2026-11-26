import { useMemo } from "react";
import { DetailHeader, GalleryCard, GalleryGrid } from "../components/Gallery";
import { Badge, Chips, Drawer, Empty, Loading, PageHeader, Row, SearchBox, Section, StatGrid, StatList, TierBadge, Toolbar } from "../components/ui";
import type { Emblem } from "../data/decode";
import { useDataset } from "../data/store";
import { ITEM_GRADES, itemTier, tierName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const TYPES: Record<number, [string, string]> = { 1: ["Dũng khí", "Courage"], 2: ["Ý chí", "Will"], 3: ["Kiến thức", "Knowledge"] };

function ArtifactDetail({ e }: { e: Emblem }) {
  const { t, L, lang } = useLang();
  const tier = itemTier(e.grade);
  return (
    <div>
      <DetailHeader
        kind="emblem"
        icon={e.icon}
        tier={tier}
        title={L(e)}
        alt={lang === "vi" ? e.en : e.vi}
        badges={
          <>
            <TierBadge tier={tier} />
            <Badge>{TYPES[e.type]?.[lang === "vi" ? 0 : 1]}</Badge>
            <Badge>ID {e.id}</Badge>
            {e.canCompose && <Badge tier={3}>{t("Có thể hợp thành", "Composable")}</Badge>}
          </>
        }
      />
      <Section title={t("Chỉ số cộng thêm", "Bonus stats")}>
        <StatList text={L(e, "stats")} />
      </Section>
      {L(e, "sk") && (
        <Section title={t("Kỹ năng", "Skill")} right={e.skCd ? <Badge>CD {e.skCd}s</Badge> : undefined}>
          <div className="rounded-xl border border-line bg-bg/40 p-3">
            <div className="font-medium text-gold-2">{L(e, "sk")}</div>
            {L(e, "skDesc") && <p className="mt-1 text-xs leading-relaxed text-text/85">{L(e, "skDesc")}</p>}
            {L(e, "skEff") && (
              <ul className="mt-2 space-y-1">
                {L(e, "skEff")
                  .split(" | ")
                  .map((x, i) => (
                    <li key={i} className="rounded-md bg-white/[0.03] px-2 py-1 text-[11px] text-muted">
                      {x}
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </Section>
      )}
      <Section title={t("Điểm sưu tập", "Collection points")}>
        <StatGrid
          items={[
            [t("Cơ bản", "Base"), e.colPt],
            [t("Đặc biệt", "Special"), e.spColPt],
            [t("Anh hùng", "Epic"), e.epicColPt],
          ]}
        />
      </Section>
    </div>
  );
}

export default function Artifacts() {
  const { t, L, lang } = useLang();
  const db = useDataset("emblems");
  const { state: s, set, openDetail, closeDetail } = useUrlState({ q: "", type: "", grade: "", id: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const ty = Number(s.type), g = Number(s.grade);
    return db.filter((e) => (!ty || e.type === ty) && (!g || e.grade === g) && m(e.s)).sort((a, b) => b.grade - a.grade || a.type - b.type);
  }, [db, s.q, s.type, s.grade]);

  const open = s.id && db ? db.find((e) => String(e.id) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Cổ vật", "Artifacts")} subtitle={t("Chỉ số, kỹ năng và điểm sưu tập của 3 nhóm Cổ vật.", "Stats, skills and collection points across the 3 artifact types.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên, chỉ số hoặc kỹ năng…", "Name, stat or skill…")} autoFocus />
          <Chips value={s.type} onChange={(type) => set({ type })} options={[{ value: "", label: t("Mọi loại", "All types") }, ...Object.entries(TYPES).map(([k, v]) => ({ value: k, label: lang === "vi" ? v[0] : v[1] }))]} />
        </Row>
        <Chips value={s.grade} onChange={(grade) => set({ grade })} options={[{ value: "", label: t("Tất cả", "All") }, ...ITEM_GRADES.map((g) => ({ value: String(g), label: tierName(itemTier(g), lang), tier: itemTier(g) }))]} />
      </Toolbar>
      {!db ? (
        <Loading />
      ) : !list.length ? (
        <Empty />
      ) : (
        <GalleryGrid>
          {list.map((e) => (
            <GalleryCard
              key={e.id}
              kind="emblem"
              icon={e.icon}
              tier={itemTier(e.grade)}
              title={L(e)}
              sub={
                <>
                  <span>{TYPES[e.type]?.[lang === "vi" ? 0 : 1]}</span>
                  {L(e, "sk") && <span>· {L(e, "sk")}</span>}
                </>
              }
              onClick={() => openDetail(e.id)}
            >
              <p className="line-clamp-2 text-xs text-muted">{L(e, "stats")}</p>
            </GalleryCard>
          ))}
        </GalleryGrid>
      )}
      <Drawer open={!!open} onClose={closeDetail}>
        {open && <ArtifactDetail e={open} />}
      </Drawer>
    </div>
  );
}
