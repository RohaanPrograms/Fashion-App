// The feed card's measurements, shared by the card and its loading skeleton so
// the skeleton has exactly the card's shape, and nothing jumps when a card
// arrives.
import { fitPhoto } from "./photoSize";

// The photos are 400 x 600; a little larger than that still looks sharp.
export const MAX_CARD_WIDTH = 420;

// The text under the photo: a 12 px gap, the TYPE · BRAND / price line (22),
// a 2 px gap, and two lines of name (54).
export const INFO_GAP = 12;
export const INFO_BLOCK = 78;
// Room kept for it when sizing the photo, plus a little slack.
const INFO_HEIGHT = INFO_GAP + INFO_BLOCK + 6;

/** The photo's size for the space the feed gives a card: the largest 2:3 box
 *  that still leaves room for the text underneath. */
export function cardPhotoSize(space: { width: number; height: number }): { width: number; height: number } {
  return fitPhoto(Math.min(space.width, MAX_CARD_WIDTH), space.height - INFO_HEIGHT);
}
