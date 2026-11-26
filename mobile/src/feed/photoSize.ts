// The feed card's photo is drawn in an exact 2:3 box (the photos are
// 400 x 600), as big as fits in the space the screen gives it. Any other
// shape would leave pale bands beside, or above and below, the photo.
//
// The arithmetic uses "x 3 / 2" and "x 2 / 3" rather than dividing by 2/3:
// 400 / (2/3) comes out as 600.0000000000001 in floating point, which would
// wrongly count as "too tall" for a 600 px space.

/** The largest 2:3 box that fits inside width x height, in whole pixels. */
export function fitPhoto(width: number, height: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const widthFits = (width * 3) / 2 <= height; // the full width can be used
  return {
    width: Math.floor(widthFits ? width : (height * 2) / 3),
    height: Math.floor(widthFits ? (width * 3) / 2 : height),
  };
}
