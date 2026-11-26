import { useMemo } from "react";
import { DetailHeader, GalleryCard, GalleryGrid } from "../components/Gallery";
import { Badge, Chips, Drawer, Empty, Loading, PageHeader, Row, SearchBox, Section, StatGrid, StatList, TierBadge, Toolbar } from "../components/ui";
import type { Avatar } from "../data/decode";
import { useDataset } from "../data/store";
import { ITEM_GRADES, itemTier, tierName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const CATS: Record<number, [string, string]> = { 1: ["Chiến đấu", "Combat"], 2: ["Ngoại hình", "Cosmetic"], 3: ["Chiến trường", "Battlefield"] };

function AvatarDetail({ a }: { a: Avatar }) {
  const { t, L, lang } = useLang();
  const tier = itemTier(a.grade);
  return (
    <div>
      <DetailHeader
        kind="avatar"
        icon={a.icon}
        tier={tier}
        title={L(a)}
        alt={lang === "vi" ? a.en : a.vi}
        badges={
          <>
            <TierBadge tier={tier} />
            <Badge>{CATS[a.cat]?.[lang === "vi" ? 0 : 1]}</Badge>
            <Badge>ID {a.id}</Badge>
            {a.canCompose && <Badge tier={3}>{t("Có thể hợp thành", "Composable")}</Badge>}
          </>
        }
      />
      <Section title={t("Chỉ số cơ bản", "Base stats")}>
        <StatList text={L(a, "add")} />
      </Section>
      {L(a, "sp") && (
        <Section title={t("Chỉ số đặc biệt", "Special stats")}>
          <StatList text={L(a, "sp")} />
        </Section>
      )}
      {L(a, "sk") && (
        <Section title={t("Kỹ năng", "Skill")}>
          <div className="rounded-xl border border-line bg-bg/40 p-3">
            <div className="font-medium text-gold-2">{L(a, "sk")}</div>
            {L(a, "skDesc") && <p className="mt-1 text-xs leading-relaxed text-text/80">{L(a, "skDesc")}</p>}
          </div>
        </Section>
      )}
      {L(a, "rel") && (
        <Section title={t("Duyên phận", "Destiny")}>
          <StatList text={L(a, "rel")} />
        </Section>
      )}
      <Section title={t("Điểm sưu tập", "Collection points")}>
        <StatGrid
          items={[
            [t("Cơ bản", "Base"), a.colPt],
            [t("Đặc biệt", "Special"), a.spColPt],
            [t("Anh hùng", "Epic"), a.epicColPt],
          ]}
        />
      </Section>
    </div>
  );
}

export default function Avatars() {
  const { t, L, lang } = useLang();
  const db = useDataset("avatars");
  const { state: s, set, openDetail, closeDetail } = useUrlState({ q: "", cat: "", grade: "", id: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const c = Number(s.cat), g = Number(s.grade);
    return db.filter((a) => (!c || a.cat === c) && (!g || a.grade === g) && m(a.s)).sort((a, b) => b.grade - a.grade);
  }, [db, s.q, s.cat, s.grade]);

  const open = s.id && db ? db.find((a) => String(a.id) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Thời trang", "Avatars")} subtitle={t("Chỉ số, kỹ năng, duyên phận & điểm sưu tập của từng thời trang.", "Stats, skills, destiny & collection points for every avatar.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên, chỉ số, kỹ năng…", "Name, stat, skill…")} autoFocus />
          <Chips value={s.cat} onChange={(cat) => set({ cat })} options={[{ value: "", label: t("Mọi loại", "All types") }, ...Object.entries(CATS).map(([k, v]) => ({ value: k, label: lang === "vi" ? v[0] : v[1] }))]} />
        </Row>
        <Chips value={s.grade} onChange={(grade) => set({ grade })} options={[{ value: "", label: t("Tất cả", "All") }, ...ITEM_GRADES.map((g) => ({ value: String(g), label: tierName(itemTier(g), lang), tier: itemTier(g) }))]} />
      </Toolbar>
      {!db ? (
        <Loading />
      ) : !list.length ? (
        <Empty />
      ) : (
        <GalleryGrid>
          {list.map((a) => (
            <GalleryCard key={a.id} kind="avatar" icon={a.icon} tier={itemTier(a.grade)} title={L(a)} sub={<span>{CATS[a.cat]?.[lang === "vi" ? 0 : 1]}</span>} onClick={() => openDetail(a.id)}>
              <p className="line-clamp-2 text-xs text-muted">{L(a, "add")}</p>
            </GalleryCard>
          ))}
        </GalleryGrid>
      )}
      <Drawer open={!!open} onClose={closeDetail}>
        {open && <AvatarDetail a={open} />}
      </Drawer>
    </div>
  );
}
