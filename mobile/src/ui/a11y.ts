// Accessibility attributes React Native's TypeScript types leave out.
// React Native Web understands more ARIA attributes than React Native's types
// declare, aria-pressed among them, so this picks the right one for the
// platform and returns it as props to spread onto a Pressable:
//   <Pressable {...toggleState(on)} />
import { Platform } from "react-native";

/** An on/off button: a screen reader says "pressed" or "not pressed". */
export function toggleState(on: boolean): object {
  return Platform.OS === "web" ? { "aria-pressed": on } : { accessibilityState: { selected: on } };
}

/** A button that opens a menu or a dialog: a screen reader says so first. */
export function popupState(kind: "menu" | "dialog"): object {
  return Platform.OS === "web" ? { "aria-haspopup": kind } : {};
}

/** Was this focus event caused by the keyboard (Tab), rather than a click?
 *  Browsers call that ":focus-visible". Always false off the web. */
export function isKeyboardFocus(event: unknown): boolean {
  if (Platform.OS !== "web") return false;
  const e = event as { target?: unknown; nativeEvent?: { target?: unknown } } | null;
  const el = (e?.nativeEvent?.target ?? e?.target) as { matches?: (selector: string) => boolean } | undefined;
  try {
    return !!el?.matches?.(":focus-visible");
  } catch {
    return false;
  }
}
