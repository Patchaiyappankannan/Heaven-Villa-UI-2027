const BASE = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function apiUrl(path) {
  return BASE + '/' + String(path || '').replace(/^\/+/, '');
}
