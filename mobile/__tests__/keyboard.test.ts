// The feed's keyboard shortcuts on a computer: → like, ← dislike, ↓ not sure,
// I details. They must never fire while typing, with a modifier key held
// (Ctrl+→ moves by word, Alt+← goes back), or while a dialog or menu is open.
import { keyAction } from "../src/feed/keyboard";

const none = { alt: false, ctrl: false, meta: false };
const free = { typing: false, overlayOpen: false };

test.each([
  ["ArrowRight", "like"],
  ["ArrowLeft", "dislike"],
  ["ArrowDown", "skip"],
  ["i", "details"],
  ["I", "details"],
])("%s → %s", (key, action) => {
  expect(keyAction(key, none, free)).toBe(action);
});

test("other keys do nothing", () => {
  for (const key of ["ArrowUp", "Enter", " ", "x", "Escape"]) expect(keyAction(key, none, free)).toBeNull();
});

test("a modifier key held: nothing (it's the browser's or the system's shortcut)", () => {
  expect(keyAction("ArrowRight", { ...none, ctrl: true }, free)).toBeNull();
  expect(keyAction("ArrowLeft", { ...none, alt: true }, free)).toBeNull();
  expect(keyAction("i", { ...none, meta: true }, free)).toBeNull();
});

test("while typing in a box: nothing", () => {
  expect(keyAction("i", none, { ...free, typing: true })).toBeNull();
  expect(keyAction("ArrowRight", none, { ...free, typing: true })).toBeNull();
});

test("while a dialog or menu is open: nothing", () => {
  expect(keyAction("ArrowRight", none, { ...free, overlayOpen: true })).toBeNull();
});
