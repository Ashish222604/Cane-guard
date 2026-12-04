import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Small data-fetching hook with loading, error, refetch, and abort handling.
 * `fetcher` must be stable (wrap it in useCallback at the call site).
 */
export function useApi(fetcher, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  useEffect(() => {
    if (!immediate) return undefined;
    const controller = new AbortController();
    let cancelled = false;

    setLoading(true);
    setError(null);
    Promise.resolve(fetcherRef.current(controller.signal))
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey, immediate]);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  return { data, loading, error, refetch, setData };
}
