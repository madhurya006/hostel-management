import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';

/** Load data from the API; returns { data, error, loading, reload }. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try { setData(await api<T>(path)); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload, setData };
}

/** Form state + submit with server-side field errors. */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: keyof T, value: unknown) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => { const { [name as string]: _, ...rest } = e; return rest; });
  };

  async function submit<R>(action: (v: T) => Promise<R>, okText?: string): Promise<R | undefined> {
    setBusy(true); setMessage(null);
    try {
      const r = await action(values);
      setErrors({});
      if (okText) setMessage({ kind: 'ok', text: okText });
      return r;
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fields);
      setMessage({ kind: 'err', text: (e as Error).message });
      return undefined;
    } finally { setBusy(false); }
  }
  return { values, setValues, set, errors, message, setMessage, busy, submit };
}
