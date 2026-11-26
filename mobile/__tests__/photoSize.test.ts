// The feed's photo frame: the largest 2:3 box that fits the space it's given.
// If the box were any other shape, the photo would leave pale bands.
import { fitPhoto } from "../src/feed/photoSize";

test("a tall space: the width decides", () => {
  expect(fitPhoto(300, 600)).toEqual({ width: 300, height: 450 });
});

test("a wide space: the height decides", () => {
  expect(fitPhoto(600, 450)).toEqual({ width: 300, height: 450 });
});

test("a space that's already 2:3 is filled exactly", () => {
  expect(fitPhoto(400, 600)).toEqual({ width: 400, height: 600 });
});

test("whole pixels, never bigger than the space", () => {
  expect(fitPhoto(301, 1000)).toEqual({ width: 301, height: 451 });
  expect(fitPhoto(1000, 301)).toEqual({ width: 200, height: 301 });
});

test("no space yet (not measured): no box", () => {
  expect(fitPhoto(0, 500)).toEqual({ width: 0, height: 0 });
  expect(fitPhoto(500, 0)).toEqual({ width: 0, height: 0 });
  expect(fitPhoto(-1, -1)).toEqual({ width: 0, height: 0 });
});

test("any space: the box fits inside it and is 2:3 to within a pixel", () => {
  for (const [w, h] of [[358, 506], [390, 844], [820, 1000], [1440, 700], [123, 457]]) {
    const box = fitPhoto(w, h);
    expect(box.width).toBeLessThanOrEqual(w);
    expect(box.height).toBeLessThanOrEqual(h);
    expect(Math.abs(box.width - (box.height * 2) / 3)).toBeLessThanOrEqual(1);
  }
});
