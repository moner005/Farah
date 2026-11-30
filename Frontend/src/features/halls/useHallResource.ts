import { useEffect, useState } from 'react';
import type { LoadState } from './hallDetails';

type Result<T> = {
  key: string;
  attempt: number;
  value: { status: 'ready'; data: T } | { status: 'error'; error: unknown };
};

export function useHallResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
): LoadState<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>();
  const [previousKey, setPreviousKey] = useState(key);

  if (key !== previousKey) {
    setPreviousKey(key);
    setResult(undefined);
  }

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({ key, attempt, value: { status: 'ready', data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ key, attempt, value: { status: 'error', error } });
      },
    );
    return () => controller.abort();
  }, [key, attempt, load]);

  if (key === null) return { status: 'unavailable' };
  if (result?.key !== key || result.attempt !== attempt)
    return { status: 'loading' };
  if (result.value.status === 'error') {
    return {
      status: 'error',
      error: result.value.error,
      retry: () => setAttempt((current) => current + 1),
    };
  }
  return result.value;
}
