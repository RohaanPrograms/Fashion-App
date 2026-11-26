// The rules for toasts, the small messages at the bottom of the screen that
// go away by themselves: newest last, no repeats, at most three at once, and
// how long each stays. Pure functions; ToastProvider.tsx draws them.

export type ToastKind = "success" | "error" | "info";
export type ToastAction = { label: string; onPress: () => void };
export type ToastInput = { kind: ToastKind; message: string; action?: ToastAction };
export type QueuedToast = ToastInput & { id: number; expiresAt: number };

export const MAX_TOASTS = 3;

/** 4 seconds; 6 for errors and for toasts with a button, to leave time to tap it. */
export function toastDuration(t: ToastInput): number {
  return t.action || t.kind === "error" ? 6000 : 4000;
}

/** Add a toast. The same message already showing isn't repeated: it moves to
 *  newest, keeps its place on screen (its id), takes the newest button, and
 *  its time restarts. Past the limit, the oldest goes. */
export function enqueue(queue: QueuedToast[], input: ToastInput, now: number, id: number): QueuedToast[] {
  const same = (t: QueuedToast) => t.kind === input.kind && t.message === input.message;
  const existing = queue.find(same);
  const next: QueuedToast = { ...input, id: existing ? existing.id : id, expiresAt: now + toastDuration(input) };
  return [...queue.filter((t) => !same(t)), next].slice(-MAX_TOASTS);
}

export function dismiss(queue: QueuedToast[], id: number): QueuedToast[] {
  return queue.filter((t) => t.id !== id);
}
