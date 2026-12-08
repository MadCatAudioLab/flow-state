// Flow State: the site can live in a subfolder (GitHub Pages serves it at
// /<repo>/), so root-relative asset paths go through the Vite base.

/** Prefixes a root-relative path ("/themes/x.css") with the app's base. */
export function assetUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return base + path;
}
