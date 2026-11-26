import { useCallback, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

/**
 * List state (search, filters, page, open detail) lives in the URL so Back/Forward and refresh restore it.
 * - Filter edits replace the history entry (typing doesn't spam history).
 * - Page changes push an entry, so Back walks pages naturally.
 * - Opening a detail (`id`) pushes an entry; closing it goes back, so Back simply closes the drawer.
 */
export function useUrlState<T extends Record<string, string>>(defaults: T) {
  const [sp, setSp] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const state = useMemo(() => {
    const s = { ...defaults } as Record<string, string>;
    for (const k of Object.keys(defaults)) {
      const v = sp.get(k);
      if (v != null) s[k] = v;
    }
    return s as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const apply = useCallback(
    (patch: Record<string, string | undefined>, resetPage: boolean, push: boolean, navState?: unknown) => {
      setSp(
        (prev) => {
          const n = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v == null || v === "" || v === (defaults as Record<string, string>)[k]) n.delete(k);
            else n.set(k, v);
          }
          if (resetPage) n.delete("page");
          return n;
        },
        { replace: !push, preventScrollReset: true, state: navState },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setSp],
  );

  const set = useCallback((patch: Partial<T>) => apply(patch, true, false), [apply]);

  const setPage = useCallback(
    (page: number) => {
      apply({ page: page <= 1 ? "" : String(page) }, false, true);
      window.scrollTo({ top: 0 });
    },
    [apply],
  );

  const openDetail = useCallback((id: string | number) => apply({ id: String(id) }, false, true, { drawer: true }), [apply]);

  const closeDetail = useCallback(() => {
    if ((location.state as { drawer?: boolean } | null)?.drawer) navigate(-1);
    else apply({ id: "" }, false, false);
  }, [apply, location.state, navigate]);

  return { state, set, setPage, openDetail, closeDetail };
}

export function usePaged<T>(list: T[], pageStr: string | undefined, size: number) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(pages, Math.max(1, parseInt(pageStr || "1", 10) || 1));
  const slice = useMemo(() => list.slice((page - 1) * size, page * size), [list, page, size]);
  return { page, pages, slice, total: list.length, start: (page - 1) * size };
}
