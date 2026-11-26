export function norm(s: string): string {
  return s
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Every whitespace-separated term of the query must appear in the haystack. */
export function matcher(q: string): (s: string) => boolean {
  const terms = norm(q).split(" ").filter(Boolean);
  if (!terms.length) return () => true;
  return (s) => terms.every((t) => s.includes(t));
}

export const fmt = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : n.toLocaleString("en-US"));

export function fmtCompact(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
  return fmt(n);
}

export function fmtDur(sec: number): string {
  if (!sec) return "0s";
  if (sec < 60) return `${sec}s`;
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [h && `${h}h`, m && `${m}m`, s && `${s}s`].filter(Boolean).join(" ");
}

export const fmtRange = (a: number, b: number, f: (n: number) => string = fmt) => (!a && !b ? "—" : a === b ? f(a) : `${f(a)} ~ ${f(b)}`);

/** Splits "a · b · c" stat strings into parts. */
export const splitStats = (s: string | undefined) => (s ? s.split(/\s+·\s+/).filter(Boolean) : []);
