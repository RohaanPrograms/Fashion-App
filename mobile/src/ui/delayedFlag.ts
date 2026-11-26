// When a loading placeholder (a "skeleton") may appear: only once a real load
// has lasted `delayMs`, so a fast load never flickers one on and off; and it
// goes the moment the load ends. The timers are handed in, so tests can use
// fake ones (useDelayedFlag.ts passes the real setTimeout).

type Options = {
  delayMs: number;
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
  onChange: (on: boolean) => void;
};

export function createDelayedFlag({ delayMs, setTimer, clearTimer, onChange }: Options) {
  let waiting: unknown = null; // the pending timer, if any
  let on = false;
  return {
    /** Tell it whether the load is still going. */
    set(active: boolean) {
      if (active) {
        if (on || waiting !== null) return; // already showing, or already waiting
        waiting = setTimer(() => {
          waiting = null;
          on = true;
          onChange(true);
        }, delayMs);
        return;
      }
      if (waiting !== null) {
        clearTimer(waiting);
        waiting = null;
      }
      if (on) {
        on = false;
        onChange(false);
      }
    },
    dispose() {
      if (waiting !== null) clearTimer(waiting);
      waiting = null;
    },
  };
}
