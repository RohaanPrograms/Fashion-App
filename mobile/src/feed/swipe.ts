// When a drag on the feed card counts. Let go past a third of the card's
// width, or flick it quickly in the direction you were dragging, and it's a
// like (right) or a dislike (left). Anything less springs back, so a nudge or
// a wobble never records a vote.
//   dx: how far the finger or mouse moved sideways, in px
//   vx: how fast it was moving when let go, in px per millisecond

export const SWIPE_DISTANCE_RATIO = 1 / 3;
export const SWIPE_VELOCITY = 0.6;
export const MIN_FLICK_DISTANCE = 40; // a shorter "flick" was probably a tap

export type SwipeDirection = "like" | "dislike";

export function swipeDecision(dx: number, vx: number, width: number): SwipeDirection | null {
  if (width <= 0) return null;
  const farEnough = Math.abs(dx) >= width * SWIPE_DISTANCE_RATIO;
  const flicked =
    Math.abs(vx) >= SWIPE_VELOCITY && Math.abs(dx) >= MIN_FLICK_DISTANCE && Math.sign(vx) === Math.sign(dx);
  if (!farEnough && !flicked) return null;
  // Flicking back the other way at the end cancels, however far it went.
  if (Math.abs(vx) >= SWIPE_VELOCITY && Math.sign(vx) !== Math.sign(dx)) return null;
  return dx > 0 ? "like" : "dislike";
}
