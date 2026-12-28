export function dataUrl(path: string): string {
  const base = import.meta.env.BASE_URL;
  const baseWithSlash = base.endsWith("/") ? base : `${base}/`;
  return `${baseWithSlash}data/${path.replace(/^\/+/, "")}`;
}
