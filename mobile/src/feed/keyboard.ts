// The feed's keyboard shortcuts on a computer:
//   →  like      ←  dislike      ↓  not sure      I  about this piece
// Never while typing in a box, with Ctrl / Alt / Cmd held (those belong to the
// browser and the system), or while a dialog or menu is open.

export type FeedKeyAction = "like" | "dislike" | "skip" | "details";

export function keyAction(
  key: string,
  mods: { alt: boolean; ctrl: boolean; meta: boolean },
  ctx: { typing: boolean; overlayOpen: boolean }
): FeedKeyAction | null {
  if (mods.alt || mods.ctrl || mods.meta || ctx.typing || ctx.overlayOpen) return null;
  switch (key) {
    case "ArrowRight":
      return "like";
    case "ArrowLeft":
      return "dislike";
    case "ArrowDown":
      return "skip";
    case "i":
    case "I":
      return "details";
    default:
      return null;
  }
}
