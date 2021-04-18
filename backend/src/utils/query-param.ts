/** Normalize Express `req.query` / `req.params` values (string | string[] | undefined). */
export function singleParam(value: unknown, fallback = ""): string {
  if (value === undefined || value === null) return fallback;
  if (Array.isArray(value)) return String(value[0] ?? fallback);
  return String(value);
}
