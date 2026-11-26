// When a drag on the feed card counts as a like or a dislike: past a third of
// the card's width, or a quick flick in the direction of the drag. Anything
// less springs back. (dx: how far the finger or mouse moved; vx: how fast it
// was moving when let go, in px per millisecond. Width 300 below.)
import { swipeDecision } from "../src/feed/swipe";

test("a short, slow drag springs back", () => {
  expect(swipeDecision(50, 0.1, 300)).toBeNull();
  expect(swipeDecision(-99, -0.2, 300)).toBeNull();
});

test("past a third of the width: right likes, left dislikes", () => {
  expect(swipeDecision(100, 0, 300)).toBe("like");
  expect(swipeDecision(-100, 0, 300)).toBe("dislike");
  expect(swipeDecision(240, 0.1, 300)).toBe("like");
});

test("a quick flick counts even when short", () => {
  expect(swipeDecision(50, 0.8, 300)).toBe("like");
  expect(swipeDecision(-50, -0.8, 300)).toBe("dislike");
});

test("a flick of a few pixels doesn't count (it was probably a tap)", () => {
  expect(swipeDecision(30, 1.2, 300)).toBeNull();
});

test("flicking back the other way cancels", () => {
  expect(swipeDecision(60, -0.9, 300)).toBeNull();
  expect(swipeDecision(-60, 0.9, 300)).toBeNull();
});

test("no width (not measured yet): nothing counts", () => {
  expect(swipeDecision(500, 2, 0)).toBeNull();
});
