/** Vite `base` in production; on github.io infer repo segment when `base` is `/`. */
function appBasePath(): string {
  const viteBase = import.meta.env.BASE_URL;
  if (viteBase !== "/") return viteBase;

  if (typeof window !== "undefined" && window.location.hostname.endsWith("github.io")) {
    const [repo] = window.location.pathname.split("/").filter(Boolean);
    if (repo) return `/${repo}/`;
  }

  return "/";
}

/** Prefix path with app base (e.g. `/l9-info/` on GitHub Pages). */
export function publicUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const rel = path.startsWith("/") ? path.slice(1) : path;
  return `${appBasePath()}${rel}`;
}