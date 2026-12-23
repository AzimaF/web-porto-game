const BASE = import.meta.env.BASE_URL || '/';

export function assetUrl(path) {
  if (!path) return path;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${BASE}${path.replace(/^\/+/, '')}`;
}
