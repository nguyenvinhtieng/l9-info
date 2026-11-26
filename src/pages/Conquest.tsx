import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Badge, Chips, Empty, Loading, PageHeader, Row, SearchBox, Section, Sprite, TableWrap, Tabs, Toolbar } from "../components/ui";
import { useDataset } from "../data/store";
import { itemTier } from "../lib/grades";
import { useLang } from "../lib/i18n";
import { fmt, fmtCompact, fmtRange, matcher, norm } from "../lib/text";
import { useUrlState } from "../lib/useUrlState";

const RANK_TIER = { S: 6, A: 5, B: 4, C: 3 } as const;
const rankTier = (r: string) => RANK_TIER[r as keyof typeof RANK_TIER] ?? 1;
const RULE_GROUPS: Record<string, [string, string]> = {
  REQUIRE: ["Điều kiện tham gia", "Entry requirements"],
  BATTLE: ["Quy tắc chiến trường", "Battlefield rules"],
  PLUNDER: ["Cướp bóc & giảm thưởng kho", "Plunder raid & vault decay"],
};

export default function Conquest() {
  const { t, L, lang } = useLang();
  const db = useDataset("conquest");
  const { state: s, set } = useUrlState({ tab: "bases", rank: "", q: "" });

  const m = useMemo(() => matcher(s.q), [s.q]);
  const g = Number(s.rank);
  const bases = useMemo(() => (db ? db.bases.filter((b) => (!g || b.gid === g) && m(b.s)) : []), [db, g, m]);
  const chests = useMemo(() => (db ? db.chests.filter((c) => !g || c.gid === g) : []), [db, g]);
  const mobs = useMemo(() => (db ? db.mobs.filter((x) => (!g || x.gid === g) && m(norm(`${x.npcId} ${x.vi} ${x.en}`))) : []), [db, g, m]);

  if (!db) return <Loading />;
  const counts = [1, 2, 3, 4].map((id) => db.bases.filter((b) => b.gid === id).length);

  return (
    <div>
      <PageHeader title={t("Chiến Tranh Chiếm Đóng", "Conquest War")} subtitle={t("Cứ điểm, rương phần thưởng (tỷ lệ thật), quái phụ bản & lịch mùa giải.", "Strongholds, reward chests (exact rates), dungeon mobs & season schedule.")} />
      <Tabs
        value={s.tab}
        onChange={(tab) => set({ tab })}
        tabs={[
          { value: "bases", label: `${t("Cứ điểm", "Strongholds")} (${db.bases.length})` },
          { value: "chests", label: `${t("Rương thưởng", "Reward chests")} (${db.chests.length})` },
          { value: "mobs", label: `${t("Quái phụ bản", "Dungeon mobs")} (${db.mobs.length})` },
          { value: "sched", label: t("Lịch & Luật", "Schedule & Rules") },
        ]}
      />
      {s.tab !== "sched" && (
        <Toolbar>
          <Row>
            {s.tab !== "chests" && <SearchBox value={s.q} onChange={(q) => set({ q })} placeholder={t("Tên cứ điểm / phụ bản / quái…", "Stronghold, dungeon or mob…")} />}
            <Chips
              value={s.rank}
              onChange={(rank) => set({ rank })}
              options={[{ value: "", label: t("Mọi hạng", "All classes") }, ...["S", "A", "B", "C"].map((r, i) => ({ value: String(i + 1), label: `${t("Hạng", "Class")} ${r} (${counts[i]})`, tier: rankTier(r) as 3 | 4 | 5 | 6 }))]}
            />
          </Row>
        </Toolbar>
      )}

      {s.tab === "bases" &&
        (!bases.length ? (
          <Empty />
        ) : (
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Hạng", "Class")}</th>
                  <th>{t("Cứ điểm", "Stronghold")}</th>
                  <th className="num">{t("Lực chiến yêu cầu", "Required CP")}</th>
                  <th className="num">{t("Chiến trường", "Battlefields")}</th>
                  <th className="num">{t("Cống nạp / Kho", "Tribute / Vault")}</th>
                  <th className="num">{t("KC Huyết Sắc", "Blood-Red Dia")}</th>
                  <th className="hidden lg:table-cell">{t("Phụ bản", "Dungeon")}</th>
                </tr>
              </thead>
              <tbody>
                {bases.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Badge tier={rankTier(b.rank) as 3}>{b.rank}</Badge>
                    </td>
                    <td>
                      <div className="font-medium">{L(b)}</div>
                      <div className="text-xs text-muted">{L(b, "grade")}</div>
                    </td>
                    <td className="num">{fmt(b.reqBp)}</td>
                    <td className="num text-xs">
                      {b.bfs} × {b.perBf}
                      <div className="text-muted">
                        {t("Tối thiểu", "Min")} {b.minMem} · {t("ghép", "match")} {b.matchMax}
                      </div>
                    </td>
                    <td className="num">
                      {b.tribPct}% / {b.savePct}%
                    </td>
                    <td className="num">
                      <div className="font-semibold text-gold-2">{fmt(b.mintDay)}/{t("ngày", "day")}</div>
                      <div className="text-xs text-muted">{fmt(b.mintHr)}/h</div>
                    </td>
                    <td className="hidden text-xs text-muted lg:table-cell">{L(b, "dg")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ))}

      {s.tab === "chests" && (
        <div className="grid gap-3 lg:grid-cols-2">
          {chests.map((c) => (
            <div key={c.cid} className="panel p-4">
              <div className="flex items-center gap-3">
                <Sprite kind="item" idx={c.icon} id={c.cid} size={44} tier={itemTier(c.grade)} />
                <div className="min-w-0">
                  <div className="font-semibold">{L(c)}</div>
                  <div className="mt-1 flex gap-1.5">
                    <Badge tier={rankTier(c.rank) as 3}>{c.rank}</Badge>
                    <Badge tier={c.typeEn === "Victory" ? 5 : undefined}>{L(c, "type")}</Badge>
                  </div>
                </div>
              </div>
              <ul className="mt-3 divide-y divide-line/70">
                {c.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2">
                    <Sprite kind="item" idx={i.icon} id={i.id} size={32} tier={itemTier(i.grade)} />
                    <Link to={`/items/${i.id}`} className={`tier-${itemTier(i.grade)} min-w-0 flex-1 truncate text-sm text-tier hover:underline`}>
                      {L(i)}
                    </Link>
                    <span className="text-xs text-muted tabular-nums">×{fmtRange(i.min, i.max)}</span>
                    <span className="w-16 text-right text-sm font-semibold text-gold-2 tabular-nums">{i.rate}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {s.tab === "mobs" &&
        (!mobs.length ? (
          <Empty />
        ) : (
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("Hạng", "Class")}</th>
                  <th className="num">Lv</th>
                  <th>{t("Quái phụ bản", "Dungeon mob")}</th>
                  <th className="num">HP</th>
                  <th className="num">ATK</th>
                  <th className="num hidden md:table-cell">DEF</th>
                  <th className="num hidden sm:table-cell">EXP</th>
                  <th className="num">Etherion</th>
                </tr>
              </thead>
              <tbody>
                {mobs.map((x) => (
                  <tr key={x.npcId}>
                    <td>
                      <Badge tier={rankTier(x.rank) as 3}>{x.rank}</Badge>
                    </td>
                    <td className="num text-muted">{x.lv}</td>
                    <td>
                      <Link to={`/monsters/${x.npcId}`} className="font-medium hover:text-gold-2">
                        {L(x)}
                      </Link>
                      <div className="text-xs text-muted">
                        #{x.npcId} · {x.dropCnt} drop
                      </div>
                    </td>
                    <td className="num">{fmtCompact(x.hp)}</td>
                    <td className="num">{fmt(x.atk)}</td>
                    <td className="num hidden text-muted md:table-cell">
                      {x.mdef}/{x.rdef}/{x.magdef}
                    </td>
                    <td className="num hidden sm:table-cell">{fmtRange(x.expMin, x.expMax, fmtCompact)}</td>
                    <td className="num text-gold-2">{x.ethRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ))}

      {s.tab === "sched" && (
        <>
          <Section title={t("Lịch mùa giải hiện tại (giờ server)", "Current season schedule (server time)")}>
            <TableWrap>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t("Mùa", "Season")}</th>
                    <th className="num">{t("Đợt", "Round")}</th>
                    <th>{t("Giai đoạn", "Phase")}</th>
                    <th>{t("Bắt đầu", "Start")}</th>
                    <th>{t("Kết thúc", "End")}</th>
                  </tr>
                </thead>
                <tbody>
                  {db.schedule
                    .filter((x) => x.rowType === "WAR")
                    .map((x, i) => (
                      <tr key={i}>
                        <td className="text-xs text-muted">{L(x, "season")}</td>
                        <td className="num">{x.num}</td>
                        <td className="font-medium">{L(x, "phase")}</td>
                        <td className="tabular-nums">{x.start}</td>
                        <td className="text-muted tabular-nums">{x.end}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </TableWrap>
          </Section>
          <Section title={t("Hoạt động chiếm đóng hàng tuần", "Weekly occupation activities")}>
            <TableWrap>
              <table className="tbl">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th>{t("Hoạt động", "Activity")}</th>
                    <th>{t("Giờ", "Time")}</th>
                    <th>{t("Thời lượng", "Duration")}</th>
                  </tr>
                </thead>
                <tbody>
                  {db.schedule
                    .filter((x) => x.rowType === "OCCUPATION")
                    .map((x, i) => (
                      <tr key={i}>
                        <td className="num text-muted">{x.num}</td>
                        <td className="font-medium">{L(x, "phase")}</td>
                        <td className="tabular-nums">{x.start}</td>
                        <td className="text-muted">{x.end}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </TableWrap>
          </Section>
          {Object.entries(RULE_GROUPS).map(([sec, name]) => {
            const rules = db.rules.filter((r) => r.sec === sec);
            if (!rules.length) return null;
            return (
              <Section key={sec} title={lang === "vi" ? name[0] : name[1]}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {rules.map((r, i) => (
                    <div key={i} className="panel p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-medium">{L(r)}</span>
                        <span className="shrink-0 font-semibold text-gold-2">{L(r, "val")}</span>
                      </div>
                      {L(r, "desc") && <p className="mt-1 text-xs text-muted">{L(r, "desc")}</p>}
                    </div>
                  ))}
                </div>
              </Section>
            );
          })}
        </>
      )}
    </div>
  );
}
