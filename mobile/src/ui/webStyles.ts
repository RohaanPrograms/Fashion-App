// Page-wide rules that React Native styles can't express, added once when the
// app starts in a browser. For now, the keyboard focus ring: ":focus-visible"
// is the browser's "focused from the keyboard" state, so Tab shows a pink
// ring around the focused button while a mouse click shows none.
import { Platform } from "react-native";

import { colors } from "../theme";

const STYLE_ID = "fitfeed-web-styles";

export function installWebStyles() {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return; // already added (say, by a hot reload)
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = [
    ":focus:not(:focus-visible) { outline: none; }",
    `:focus-visible { outline: 2px solid ${colors.accent}; outline-offset: 2px; }`,
  ].join("\n");
  document.head.appendChild(style);
}
