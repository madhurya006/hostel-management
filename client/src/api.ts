export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data.fields || {});
  return data as T;
}

export const CURRENCY = '₹';
export const money = (n: number) => `${CURRENCY}${Number(n).toLocaleString('en-IN')}`;
export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d.replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const CATEGORY_LABELS: Record<string, string> = {
  househelp: 'House help', maintenance: 'Maintenance', food: 'Food', staff: 'Staff',
  room_related: 'Room related', other: 'Other',
};

/** Show an API error the way the PHP pages did: a browser alert. Field errors are listed. */
export function alertError(e: unknown) {
  if (e instanceof ApiError && Object.keys(e.fields).length) alert(Object.values(e.fields).join('\n'));
  else alert((e as Error).message);
}
