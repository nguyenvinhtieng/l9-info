import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type Lang = "vi" | "en";

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Pick the right-language literal. */
  t: (vi: string, en: string) => string;
  /** Pick `obj.vi`/`obj.en`, or `obj[base+"Vi"]`/`obj[base+"En"]` when `base` is given. */
  L: (obj: object | undefined | null, base?: string) => string;
}

const Ctx = createContext<LangCtx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem("lang") === "en" ? "en" : "vi"));
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("lang", l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);
  const value = useMemo<LangCtx>(() => {
    const t = (vi: string, en: string) => (lang === "vi" ? vi : en);
    const L = (obj: object | undefined | null, base?: string) => {
      if (!obj) return "";
      const o = obj as Record<string, unknown>;
      const k = base ? `${base}${lang === "vi" ? "Vi" : "En"}` : lang;
      const alt = base ? `${base}${lang === "vi" ? "En" : "Vi"}` : lang === "vi" ? "en" : "vi";
      return String(o[k] || o[alt] || "");
    };
    return { lang, setLang, t, L };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang outside LangProvider");
  return c;
}
