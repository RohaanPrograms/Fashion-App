// Whether a dialog or menu is open right now. The feed's keyboard shortcuts
// check it, so pressing → while a dialog is open doesn't like the card behind.
// Dialogs and menus call useOverlay(visible) to be counted while open.
import { useEffect } from "react";

let open = 0;

export function isOverlayOpen(): boolean {
  return open > 0;
}

export function useOverlay(visible: boolean) {
  useEffect(() => {
    if (!visible) return;
    open += 1;
    return () => {
      open -= 1;
    };
  }, [visible]);
}
