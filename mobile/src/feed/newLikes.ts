// How many likes have landed since the Wardrobe was last opened: the pink
// badge on the Wardrobe tab. Shows where likes go without a toast for every
// single like. A value shared by the feed (adds) and the wardrobe (clears),
// read with useSyncExternalStore, like the start-over signal.
import { useSyncExternalStore } from "react";

let count = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** A like was saved. */
export function bumpNewLikes() {
  count += 1;
  emit();
}

/** The wardrobe was opened. */
export function clearNewLikes() {
  if (count === 0) return;
  count = 0;
  emit();
}

export function currentNewLikes(): number {
  return count;
}

export function subscribeToNewLikes(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNewLikes(): number {
  return useSyncExternalStore(subscribeToNewLikes, currentNewLikes, () => 0);
}

/** The badge's text: nothing at 0, then "1"…"9", then "9+". */
export function badgeText(n: number): string | undefined {
  if (n <= 0) return undefined;
  return n > 9 ? "9+" : String(n);
}
