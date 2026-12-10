import { useEffect, useState } from 'react';

// Read the clock once at module load so the first render stays pure; the
// interval below keeps every mounted screen fresh afterwards.
const initialNow = Date.now();

/** Re-renders on an interval so time-based nearby windows can expire. */
export function useNow(intervalMs = 10_000): number {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
