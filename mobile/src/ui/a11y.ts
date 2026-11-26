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
