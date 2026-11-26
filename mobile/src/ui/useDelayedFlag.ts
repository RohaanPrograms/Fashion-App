// The React side of delayedFlag.ts: true once `active` has stayed true for
// `delayMs` (200 ms by default), false again the moment it turns false.
//   const showSkeleton = useDelayedFlag(items === null);
import { useEffect, useRef, useState } from "react";

import { createDelayedFlag } from "./delayedFlag";

export function useDelayedFlag(active: boolean, delayMs = 200): boolean {
  const [on, setOn] = useState(false);
  const flag = useRef<ReturnType<typeof createDelayedFlag> | null>(null);
  if (flag.current === null) {
    flag.current = createDelayedFlag({
      delayMs,
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
      onChange: setOn,
    });
  }

  useEffect(() => {
    flag.current?.set(active);
  }, [active]);
  useEffect(() => () => flag.current?.dispose(), []);

  // "&& active" hides it on the very render the load ends, before the effect runs.
  return on && active;
}
