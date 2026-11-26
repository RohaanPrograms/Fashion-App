// The rules for toasts (the small messages at the bottom of the screen):
// newest last, no repeats, at most three, and how long each stays.
import { MAX_TOASTS, dismiss, enqueue, toastDuration, type QueuedToast } from "../src/ui/toast/toastQueue";

const saved = { kind: "success" as const, message: "Set saved" };
const failed = { kind: "error" as const, message: "That swipe didn't save." };

test("a new toast goes last and lasts 4 seconds", () => {
  expect(enqueue([], saved, 1000, 1)).toEqual([{ ...saved, id: 1, expiresAt: 5000 }]);
});

test("errors, and toasts with a button, last 6 seconds", () => {
  expect(toastDuration(saved)).toBe(4000);
  expect(toastDuration(failed)).toBe(6000);
  expect(toastDuration({ ...saved, action: { label: "Undo", onPress: () => {} } })).toBe(6000);
});

test("the same message isn't shown twice: it restarts its time and moves to newest", () => {
  let q = enqueue([], failed, 0, 1);
  q = enqueue(q, saved, 100, 2);
  q = enqueue(q, failed, 2000, 3);
  expect(q.map((t) => t.message)).toEqual(["Set saved", "That swipe didn't save."]);
  expect(q[1]).toMatchObject({ id: 1, expiresAt: 8000 });
});

test("the same words with a different kind are different toasts", () => {
  let q = enqueue([], { kind: "info", message: "Hi" }, 0, 1);
  q = enqueue(q, { kind: "error", message: "Hi" }, 0, 2);
  expect(q).toHaveLength(2);
});

test(`at most ${MAX_TOASTS} at once: a fourth pushes out the oldest`, () => {
  let q: QueuedToast[] = [];
  for (let i = 1; i <= 4; i++) q = enqueue(q, { kind: "info", message: `m${i}` }, 0, i);
  expect(q.map((t) => t.message)).toEqual(["m2", "m3", "m4"]);
});

test("dismiss removes just that toast", () => {
  let q = enqueue([], saved, 0, 1);
  q = enqueue(q, failed, 0, 2);
  expect(dismiss(q, 1).map((t) => t.id)).toEqual([2]);
  expect(dismiss(q, 99)).toHaveLength(2);
});

test("a repeated toast keeps the newest button (a fresh Retry)", () => {
  const first = () => {};
  const second = () => {};
  let q = enqueue([], { ...failed, action: { label: "Retry", onPress: first } }, 0, 1);
  q = enqueue(q, { ...failed, action: { label: "Retry", onPress: second } }, 10, 2);
  expect(q).toHaveLength(1);
  expect(q[0].action?.onPress).toBe(second);
});
