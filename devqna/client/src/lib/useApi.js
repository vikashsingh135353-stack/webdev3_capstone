import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

/** Loads `path` and reloads it when the path or the signed-in user changes. */
export function useApi(path) {
  const { ready, user } = useAuth();
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!ready || !path) return undefined;
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ path, data: null, error });
      });
    return () => controller.abort();
  }, [path, ready, userId, version]);

  const current = state.path === path;
  const setData = useCallback(
    (update) => setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update })),
    [],
  );

  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !current,
    reload: useCallback(() => setVersion((v) => v + 1), []),
    setData,
  };
}
