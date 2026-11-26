// When a loading placeholder (a "skeleton") may appear: only once a real load
// has lasted 200 ms, so fast loads never flicker; and it goes the moment the
// load ends. Timers are faked so the tests run instantly.
import { createDelayedFlag } from "../src/ui/delayedFlag";

function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimer: (fn: () => void, ms: number) => {
      const id = nextId++;
      pending.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimer: (id: unknown) => {
      pending.delete(id as number);
    },
    advance(ms: number) {
      now += ms;
      for (const [id, t] of [...pending]) {
        if (t.at <= now) {
          pending.delete(id);
          t.fn();
        }
      }
    },
    waiting: () => pending.size,
  };
}

function setup() {
  const timers = fakeTimers();
  const changes: boolean[] = [];
  const flag = createDelayedFlag({
    delayMs: 200,
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
    onChange: (on) => changes.push(on),
  });
  return { timers, changes, flag };
}

test("a load that ends before 200 ms never shows a placeholder", () => {
  const { timers, changes, flag } = setup();
  flag.set(true);
  timers.advance(150);
  flag.set(false);
  timers.advance(500);
  expect(changes).toEqual([]);
  expect(timers.waiting()).toBe(0);
});

test("a load still going at 200 ms shows it, not a moment before", () => {
  const { timers, changes, flag } = setup();
  flag.set(true);
  timers.advance(199);
  expect(changes).toEqual([]);
  timers.advance(1);
  expect(changes).toEqual([true]);
});

test("when the load ends the placeholder goes at once", () => {
  const { timers, changes, flag } = setup();
  flag.set(true);
  timers.advance(300);
  flag.set(false);
  expect(changes).toEqual([true, false]);
});

test("saying 'still loading' again doesn't restart the wait", () => {
  const { timers, changes, flag } = setup();
  flag.set(true);
  timers.advance(150);
  flag.set(true);
  timers.advance(50);
  expect(changes).toEqual([true]);
});

test("dispose cancels a pending wait", () => {
  const { timers, changes, flag } = setup();
  flag.set(true);
  flag.dispose();
  timers.advance(1000);
  expect(changes).toEqual([]);
});
