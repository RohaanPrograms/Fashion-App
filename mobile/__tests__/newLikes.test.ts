// The Wardrobe tab's pink badge: how many likes have landed since the
// wardrobe was last opened.
import { badgeText, bumpNewLikes, clearNewLikes, currentNewLikes, subscribeToNewLikes } from "../src/feed/newLikes";

beforeEach(() => clearNewLikes());

test("each saved like adds one; opening the wardrobe clears them", () => {
  bumpNewLikes();
  bumpNewLikes();
  bumpNewLikes();
  expect(currentNewLikes()).toBe(3);
  clearNewLikes();
  expect(currentNewLikes()).toBe(0);
});

test("the tab hears every change, and nothing once it stops listening", () => {
  const heard = jest.fn();
  const stop = subscribeToNewLikes(heard);
  bumpNewLikes();
  clearNewLikes();
  clearNewLikes(); // already zero: nothing to tell
  expect(heard).toHaveBeenCalledTimes(2);
  stop();
  bumpNewLikes();
  expect(heard).toHaveBeenCalledTimes(2);
});

test.each([
  [0, undefined],
  [1, "1"],
  [9, "9"],
  [10, "9+"],
  [42, "9+"],
])("badge for %i new likes: %p", (count, text) => {
  expect(badgeText(count)).toBe(text);
});
