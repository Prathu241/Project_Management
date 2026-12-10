import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errMsg } from './api';

/** Tiny data hook: const { data, loading, error, reload, setData } = useFetch('/teams', { params }) */
export function useFetch(url, opts = {}) {
  const [data, setData] = useState(opts.initial ?? null);
  const [loading, setLoading] = useState(!!url);
  const [error, setError] = useState(null);
  const key = JSON.stringify([url, opts.params]);
  const live = useRef(true);

  const load = useCallback(async (silent) => {
    if (!url) return;
    if (!silent) setLoading(true);
    try {
      const r = await api.get(url, { params: opts.params });
      if (live.current) { setData(r.data); setError(null); }
    } catch (e) {
      if (live.current) setError(errMsg(e));
    } finally {
      if (live.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    live.current = true;
    load();
    return () => { live.current = false; };
  }, [load]);

  return { data, loading, error, reload: () => load(true), setData };
}
