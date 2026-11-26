import { useEffect, useState } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { useManifest } from "../data/store";
import { useLang } from "../lib/i18n";
import { cx } from "./ui";

const I = {
  home: "M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  item: "M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10",
  mob: "M12 3c-4 0-7 3-7 7 0 2 1 4 2 5v4l2-1 1 2 2-2 2 2 1-2 2 1v-4c1-1 2-3 2-5 0-4-3-7-7-7zM9 10h.01M15 10h.01",
  skill: "M13 2 4 14h7l-1 8 9-12h-7z",
  job: "M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.5 6.5 19.5l1-6.3L3 8.9 9 8z",
  carving: "M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  stats: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  weapon: "M14.5 3 21 3v6.5L9 21.5 2.5 15zM5 13l6 6M3 21l3-3",
  armor: "M12 2 4 5v6c0 5 3.5 9.5 8 11 4.5-1.5 8-6 8-11V5z",
  relic: "M12 2 6 8l6 14 6-14zM6 8h12",
  avatar: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0",
  mount: "M4 18c0-5 3-9 8-9l4-5 1 4 3 2-2 3h-3l-2 5H4z",
  emblem: "M12 2a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM8.5 15 7 22l5-3 5 3-1.5-7",
  conquest: "M5 21V4M5 4h11l-2 4 2 4H5",
};

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={cx("size-[18px] shrink-0", className)}>
      <path d={d} />
    </svg>
  );
}

export function useNav() {
  const { t } = useLang();
  return [
    {
      group: t("Tra cứu", "Lookup"),
      items: [
        { to: "/items", label: t("Vật phẩm & Drop", "Items & Drops"), icon: I.item, key: "items" },
        { to: "/monsters", label: t("Quái / Boss", "Monsters / Bosses"), icon: I.mob, key: "mobs" },
        { to: "/skills", label: t("Kỹ năng", "Skills"), icon: I.skill, key: "skills" },
        { to: "/classes", label: t("Nghề & Tag ẩn", "Classes"), icon: I.job, key: "jobs" },
      ],
    },
    {
      group: t("Hệ thống", "Systems"),
      items: [
        { to: "/carving", label: t("Khắc Ấn & Tabula", "Carving & Tabula"), icon: I.carving, key: "carving" },
        { to: "/stats", label: t("Chỉ số & Lực chiến", "Stats & CP"), icon: I.stats, key: "statDefs" },
        { to: "/weapons", label: t("Thông thạo Vũ khí", "Weapon Mastery"), icon: I.weapon, key: "weapons" },
        { to: "/armor", label: t("Thông thạo Giáp", "Armor Mastery"), icon: I.armor, key: "" },
        { to: "/relics", label: t("Thánh vật", "Relics"), icon: I.relic, key: "relics" },
      ],
    },
    {
      group: t("Sưu tập", "Collection"),
      items: [
        { to: "/avatars", label: t("Thời trang", "Avatars"), icon: I.avatar, key: "avatars" },
        { to: "/mounts", label: t("Thú cưỡi", "Mounts"), icon: I.mount, key: "vehicles" },
        { to: "/artifacts", label: t("Cổ vật", "Artifacts"), icon: I.emblem, key: "emblems" },
        { to: "/conquest", label: t("Chiến Tranh Chiếm Đóng", "Conquest War"), icon: I.conquest, key: "conquestBases" },
      ],
    },
  ];
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="inline-flex rounded-lg border border-line bg-bg/60 p-0.5 text-xs">
      {(["vi", "en"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} className={cx("h-7 rounded-md px-2.5 font-semibold uppercase transition", lang === l ? "bg-gold/20 text-gold-2" : "text-muted hover:text-text")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const nav = useNav();
  const { t } = useLang();
  const link = ({ isActive }: { isActive: boolean }) =>
    cx("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition", isActive ? "bg-gold/12 text-gold-2 shadow-[inset_2px_0_0_var(--color-gold)]" : "text-muted hover:bg-white/[0.04] hover:text-text");
  return (
    <nav className="flex flex-col gap-5 p-3">
      <NavLink to="/" end className={link} onClick={onNavigate}>
        <Icon d={I.home} />
        {t("Trang chủ", "Home")}
      </NavLink>
      {nav.map((g) => (
        <div key={g.group}>
          <div className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.18em] text-muted/70 uppercase">{g.group}</div>
          <div className="flex flex-col gap-0.5">
            {g.items.map((i) => (
              <NavLink key={i.to} to={i.to} className={link} onClick={onNavigate}>
                <Icon d={i.icon} />
                {i.label}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl border border-gold/30 bg-gradient-to-br from-gold/25 to-transparent font-display text-sm font-bold text-gold-2">L9</span>
      <span className="leading-tight">
        <span className="block font-display text-[15px] font-bold tracking-wider text-text">L9 Codex</span>
        <span className="block text-[11px] text-muted">Lord Nine Database</span>
      </span>
    </NavLink>
  );
}

export default function Layout() {
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const manifest = useManifest();
  const { t } = useLang();
  useEffect(() => setMenu(false), [loc.pathname]);

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-panel/70 backdrop-blur lg:flex">
        <div className="flex h-16 items-center border-b border-line px-4">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar />
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3">
          <LangSwitch />
          {manifest && <span className="text-[11px] text-muted">Data {manifest.updatedAt}</span>}
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <LangSwitch />
          <button onClick={() => setMenu(true)} className="grid size-9 place-items-center rounded-lg border border-line text-muted" aria-label="Menu">
            <Icon d="M4 6h16M4 12h16M4 18h16" />
          </button>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto border-r border-line bg-panel">
            <div className="flex h-14 items-center border-b border-line px-4">
              <Brand />
            </div>
            <Sidebar onNavigate={() => setMenu(false)} />
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
        <footer className="mt-16 border-t border-line pt-6 pb-4 text-center text-xs leading-relaxed text-muted">
          {t("Dữ liệu tổng hợp từ", "Data sourced from")}{" "}
          <a href="https://l9info.site/" target="_blank" rel="noreferrer" className="text-gold hover:underline">
            l9info.site
          </a>{" "}
          (0xGarrick). {t("Chỉ mang tính tham khảo. Không liên kết với nhà phát hành Lord Nine.", "For reference only. Not affiliated with the publisher of Lord Nine.")}
        </footer>
      </main>
      <ScrollRestoration getKey={(l) => l.pathname + l.search} />
    </div>
  );
}

export { Icon, I as Icons };
