import { Link, Navigate, useParams } from "react-router-dom";
import { BackButton, Badge, Empty, Loading, Section, Sprite, StatGrid, TableWrap } from "../components/ui";
import { useDataset } from "../data/store";
import { itemTier, mobGradeName } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { fmt, fmtDur, fmtRange } from "../lib/text";
import { RateBar } from "./ItemDetail";
import { mobTier } from "./Monsters";

export default function MonsterDetail() {
  const { id } = useParams();
  const npcId = Number(id);
  const { t, L, lang } = useLang();
  const mons = useDataset("monsters");
  const drops = useDataset("drops");

  if (!mons || !drops) return <Loading />;
  const m = mons.byId.get(npcId);
  if (m && m.npcId !== npcId) return <Navigate to={`/monsters/${m.npcId}`} replace />;
  const dm = drops.mobById.get(npcId);
  if (!m && !dm) return <Empty>{t("Không tìm thấy quái", "Monster not found")} #{id}</Empty>;

  const name = m ? L(m) : L(dm);
  const alt = m ? (lang === "vi" ? m.en : m.vi) : dm ? (lang === "vi" ? dm.en : dm.vi) : "";
  const grade = m?.grade ?? dm!.grade;
  const lv = m?.lv ?? dm!.lv;
  const table = drops.byMob.get(m?.dropId || npcId) ?? [];
  const aliases = m?.aliases ?? [];

  return (
    <div>
      <BackButton to="/monsters" label={t("Quái / Boss", "Monsters")} />
      <div className="panel mb-2 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{name}</h1>
            <p className="text-sm text-muted">{alt}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge>Lv {lv}</Badge>
              <Badge tier={mobTier(grade)}>{mobGradeName(grade, lang)}</Badge>
              <Badge>ID {npcId}</Badge>
              {m && <Badge>{m.aggro === 1 ? t("Chủ động", "Aggressive") : t("Bị động", "Passive")}</Badge>}
              {dm?.getRate && <Badge>{t("Tỷ lệ nhận drop", "Drop roll")} {dm.getRate}</Badge>}
            </div>
            {aliases.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                {t("Cùng dữ liệu với ID", "Same data as IDs")}: {aliases.join(", ")}
              </p>
            )}
          </div>
          {m && m.maps.length > 0 && (
            <div className="flex max-w-md flex-wrap justify-end gap-1.5">
              {m.maps.map((x) => (
                <Link key={x.id} to={`/monsters?map=${x.id}`} className="rounded-lg border border-line px-2.5 py-1 text-xs text-muted hover:border-gold/40 hover:text-gold-2">
                  {L(x)}
                </Link>
              ))}
            </div>
          )}
        </div>

        {m && (
          <>
            <Section title={t("Chỉ số chiến đấu", "Combat stats")}>
              <StatGrid
                items={[
                  [t("HP tối đa", "Max HP"), fmt(m.hp)],
                  [t("Tấn công", "Attack"), fmt(m.atk)],
                  [t("Chính xác", "Accuracy"), fmt(m.acc)],
                  [t("Phòng thủ cận chiến", "Melee DEF"), fmt(m.mdef)],
                  [t("Phòng thủ tầm xa", "Ranged DEF"), fmt(m.rdef)],
                  [t("Phòng thủ phép", "Magic DEF"), fmt(m.magdef)],
                  [t("Né cận chiến", "Melee EVA"), fmt(m.meva)],
                  [t("Né tầm xa", "Ranged EVA"), fmt(m.reva)],
                  [t("Né phép", "Magic EVA"), fmt(m.mageva)],
                  [t("Chí mạng", "Critical"), fmt(m.crit)],
                  [t("Chống chí mạng", "Crit Res"), fmt(m.critRes)],
                  [t("Xuyên phòng thủ", "Def Pen"), fmt(m.defPen)],
                  [t("Sức bền", "Endurance"), fmt(m.endur)],
                  [t("Bỏ qua sức bền", "Endurance Ignore"), fmt(m.endurIgn)],
                  [t("Xuyên khiên", "Shield Pen"), fmt(m.shPen)],
                  [t("ST cận chiến %", "Melee DMG %"), fmt(m.mdmg)],
                  [t("ST tầm xa %", "Ranged DMG %"), fmt(m.rdmg)],
                  [t("ST phép %", "Magic DMG %"), fmt(m.magdmg)],
                ]}
              />
            </Section>
            <Section title={t("AI, phần thưởng & di chuyển", "AI, rewards & movement")}>
              <StatGrid
                items={[
                  ["EXP", fmtRange(m.expMin, m.expMax)],
                  ["Kill Point", fmt(m.killPt)],
                  [t("Hồi sinh", "Respawn"), fmtRange(m.respMin, m.respMax, fmtDur)],
                  [t("Hồi sinh cố định", "Fixed respawn"), fmtRange(m.fixMin, m.fixMax, fmtDur)],
                  [t("Tầm phát hiện", "Detect range"), fmt(m.detect)],
                  [t("Tầm truy đuổi", "Trace range"), fmt(m.trace)],
                  [t("Tốc độ đi", "Move speed"), `${m.spdMv} / ${m.spdMvB}`],
                  [t("Tốc độ đuổi", "Chase speed"), `${m.spdCh} / ${m.spdChB}`],
                  [t("Kích thước", "Scale"), `${m.scale}x`],
                ]}
              />
            </Section>
            {m.skills.length > 0 && (
              <Section title={`${t("Kỹ năng", "Skills")} (${m.skills.length})`}>
                <div className="flex flex-wrap gap-1.5">
                  {m.skills.map((s) => (
                    <span key={s.id} className="rounded-lg border border-line bg-bg/40 px-2 py-1 font-mono text-xs text-muted" title={String(s.id)}>
                      {s.kr}
                    </span>
                  ))}
                </div>
              </Section>
            )}
          </>
        )}
      </div>

      <Section title={`${t("Bảng rơi đồ", "Drop table")} (${table.length})`}>
        {!table.length ? (
          <Empty>{t("Quái này chưa có dữ liệu rơi đồ.", "No drop data for this monster.")}</Empty>
        ) : (
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Vật phẩm", "Item")}</th>
                  <th className="num">{t("Số lượng", "Qty")}</th>
                  <th className="num">{t("Tỷ lệ", "Rate")}</th>
                </tr>
              </thead>
              <tbody>
                {table.map((d, i) => {
                  const tier = itemTier(d.item.grade);
                  return (
                    <tr key={i}>
                      <td>
                        <Link to={`/items/${d.item.id}`} className="flex items-center gap-3">
                          <Sprite kind="item" idx={d.item.icon} id={d.item.id} size={36} tier={tier} />
                          <span className="min-w-0">
                            <span className={`tier-${tier} block truncate font-medium text-tier hover:underline`}>{L(d.item)}</span>
                            <span className="text-xs text-muted">
                              #{d.item.id}
                              {d.item.bound && ` · ${t("Khóa", "Bound")}`}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="num">{d.qty}</td>
                      <td className="num">
                        <RateBar rate={d.rate} label={d.rateStr} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
