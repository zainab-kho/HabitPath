// @/hooks/useActiveTimer.ts
// the running (or paused) habit timer, kept up to date as it changes anywhere in the app
import { useEffect, useState } from 'react';

import { ActiveTimer, getActiveTimer, subscribeToTimer } from '@/lib/habitTimer';

export function useActiveTimer(): ActiveTimer | null {
  const [timer, setTimer] = useState<ActiveTimer | null>(null);

  useEffect(() => {
    let alive = true;
    getActiveTimer().then(t => { if (alive) setTimer(t); });
    const unsubscribe = subscribeToTimer(t => setTimer(t));
    return () => { alive = false; unsubscribe(); };
  }, []);

  return timer;
}
