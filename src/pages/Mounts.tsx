import { useMemo } from "react";
import { DetailHeader, GalleryCard, GalleryGrid } from "../components/Gallery";
import { Badge, Chips, Drawer, Empty, Loading, PageHeader, Row, SearchBox, Section, StatList, TableWrap, TierBadge, Toolbar } from "../components/ui";
import type { Vehicle } from "../data/decode";
import { useDataset } from "../data/store";
import { tierName, VEHICLE_GRADES, vehicleTier } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { matcher } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

function MountDetail({ v }: { v: Vehicle }) {
  const { t, L, lang } = useLang();
  const tier = vehicleTier(v.grade);
  return (
    <div>
      <DetailHeader
        kind="vehicle"
        icon={v.icon}
        tier={tier}
        title={L(v)}
        alt={lang === "vi" ? v.en : v.vi}
        badges={
          <>
            <TierBadge tier={tier} />
            <Badge>ID {v.id}</Badge>
            <Badge>
              {v.gearSlots} {t("ô trang bị", "gear slots")}
            </Badge>
          </>
        }
      />
      {(L(v, "actSk") || L(v, "pasSk")) && (
        <Section title={t("Kỹ năng", "Skills")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {L(v, "actSk") && (
              <div className="rounded-xl border border-line bg-bg/40 p-3">
                <div className="text-[11px] text-muted">{t("Chủ động", "Active")}</div>
                <div className="font-medium text-gold-2">{L(v, "actSk")}</div>
              </div>
            )}
            {L(v, "pasSk") && (
              <div className="rounded-xl border border-line bg-bg/40 p-3">
                <div className="text-[11px] text-muted">{t("Bị động", "Passive")}</div>
                <div className="font-medium text-gold-2">{L(v, "pasSk")}</div>
              </div>
            )}
          </div>
          {L(v, "skDesc") && <p className="mt-2 text-xs leading-relaxed text-text/80">{L(v, "skDesc")}</p>}
        </Section>
      )}
      <Section title={t("Tổng chỉ số trang bị (+0 → +10)", "Total equip stats (+0 → +10)")}>
        <div className="space-y-2 text-xs">
          <div className="flex gap-2">
            <Badge>+0</Badge>
            <StatList text={L(v, "eq0")} />
          </div>
          <div className="flex gap-2">
            <Badge tier={5}>+10</Badge>
            <StatList text={L(v, "eq10")} />
          </div>
        </div>
      </Section>
      <Section title={t("Tổng chỉ số sở hữu (+0 → +10)", "Total possess stats (+0 → +10)")}>
        <div className="space-y-2 text-xs">
          <div className="flex gap-2">
            <Badge>+0</Badge>
            <StatList text={L(v, "pos0")} />
          </div>
          <div className="flex gap-2">
            <Badge tier={5}>+10</Badge>
            <StatList text={L(v, "pos10")} />
          </div>
        </div>
      </Section>
      {v.gears.length > 0 && (
        <Section title={t("Chi tiết từng ô trang bị", "Per-slot gear")}>
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Ô", "Slot")}</th>
                  <th>{t("Trang bị +0 → +10", "Equip +0 → +10")}</th>
                  <th>{t("Sở hữu +0 → +10", "Possess +0 → +10")}</th>
                </tr>
              </thead>
              <tbody>
                {v.gears.map((g) => (
                  <tr key={g.slot}>
                    <td className="font-medium whitespace-nowrap">{L(g)}</td>
                    <td className="text-xs">
                      <span className="text-muted">{L(g, "eq0")}</span> → <span className="text-gold-2">{L(g, "eq10")}</span>
                    </td>
                    <td className="text-xs">
                      <span className="text-muted">{L(g, "pos0")}</span> → <span className="text-gold-2">{L(g, "pos10")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Section>
      )}
    </div>
  );
}

export default function Mounts() {
  const { t, L, lang } = useLang();
  const db = useDataset("vehicles");
  const { state: s, set, openDetail, closeDetail } = useUrlState({ q: "", grade: "", lv: "10", id: "" });

  const list = useMemo(() => {
    if (!db) return [];
    const m = matcher(s.q);
    const g = s.grade === "" ? null : Number(s.grade);
    return db.filter((v) => (g == null || (g === 0 ? vehicleTier(v.grade) === "skin" : v.grade === g)) && m(v.s));
  }, [db, s.q, s.grade]);

  const open = s.id && db ? db.find((v) => String(v.id) === s.id) : undefined;

  return (
    <div>
      <PageHeader title={t("Thú cưỡi", "Mounts")} subtitle={t("4 ô trang bị thú cưỡi (+0 → +10), chỉ số trang bị/sở hữu & kỹ năng.", "4 mount gear slots (+0 → +10), equip/possess stats & skills.")} />
      <Toolbar>
        <Row>
          <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên, kỹ năng hoặc chỉ số…", "Name, skill or stat…")} autoFocus />
          <Chips
            value={s.lv}
            onChange={(lv) => set({ lv })}
            options={[
              { value: "10", label: t("Trang bị +10", "Gear +10") },
              { value: "0", label: t("Trang bị +0", "Gear +0") },
            ]}
          />
        </Row>
        <Chips
          value={s.grade}
          onChange={(grade) => set({ grade })}
          options={[{ value: "", label: t("Tất cả", "All") }, ...VEHICLE_GRADES.map((g) => ({ value: String(g), label: tierName(g === 0 ? "skin" : vehicleTier(g), lang), tier: g === 0 ? ("skin" as const) : vehicleTier(g) }))]}
        />
      </Toolbar>
      {!db ? (
        <Loading />
      ) : !list.length ? (
        <Empty />
      ) : (
        <GalleryGrid>
          {list.map((v) => (
            <GalleryCard key={v.id} kind="vehicle" icon={v.icon} tier={vehicleTier(v.grade)} title={L(v)} sub={L(v, "actSk") && <span>{L(v, "actSk")}</span>} onClick={() => openDetail(v.id)}>
              <p className="line-clamp-2 text-xs text-muted">{L(v, s.lv === "0" ? "eq0" : "eq10")}</p>
            </GalleryCard>
          ))}
        </GalleryGrid>
      )}
      <Drawer open={!!open} onClose={closeDetail} wide>
        {open && <MountDetail v={open} />}
      </Drawer>
    </div>
  );
}
