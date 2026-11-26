// Design tokens: every colour, font, size and timing the app uses, in one
// place. Screens use these names (colors.ink, space.lg, typography.heading)
// instead of typing "#1B1418" or 16, so the whole look can change from this
// file. The palette and type follow the project's landing page: warm paper,
// plum-black ink, and one shocking pink used sparingly.
import { Platform, StyleSheet, type TextStyle, type ViewStyle } from "react-native";

// ---------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------
const palette = {
  paper: "#ECE6E2", // the app's background: warm porcelain
  panel: "#E3DBD6", // a step darker: photo placeholders, skeletons, the desktop backdrop
  surface: "#F6F2EF", // a step lighter: dialogs, menus, text fields, round buttons
  ink: "#1B1418", // text and main buttons: plum-black (14.6:1 on paper)
  inkHover: "#352A30", // a main button under the mouse
  inkSoft: "#6A5E64", // secondary text (5.0:1 on paper)
  line: "rgba(27, 20, 24, 0.16)", // outlines
  lineSoft: "rgba(27, 20, 24, 0.09)", // faint dividers
  // Pink: likes, the builder's picks, progress dots, badges. Never text under
  // 18 px: on paper it's 3.9:1, below the 4.5:1 that small text needs.
  accent: "#E00A66",
  accentHover: "#C70859",
  accentInk: "#FFFFFF", // text on pink (4.8:1)
  accentOnDark: "#FF2E82", // pink on ink-coloured surfaces (5.1:1)
  danger: "#B3261E", // destructive actions only, so "delete" never looks like "like"
  dangerHover: "#9A1F18",
  dangerInk: "#FFFFFF",
  paperSoft: "rgba(236, 230, 226, 0.78)", // secondary text on dark surfaces
  lineOnDark: "rgba(236, 230, 226, 0.2)", // dividers on dark surfaces
  veil: "rgba(246, 242, 239, 0.9)", // the pale disc behind buttons that sit on photos
  successOnDark: "#7FD1A8", // toast icons
  dangerOnDark: "#FF8A80",
  scrim: "rgba(27, 20, 24, 0.45)", // behind dialogs
  panelScrim: "rgba(27, 20, 24, 0.9)", // the ⓘ panel over a photo
};

export const colors = {
  ...palette,
  // The names screens used before the polish pass. They point at the new
  // palette, so every screen takes the new colours at once; they're removed
  // once every screen uses the names above.
  background: palette.paper,
  text: palette.ink,
  muted: palette.inkSoft,
  primary: palette.ink,
  primaryText: palette.paper,
  border: palette.line,
  error: palette.danger,
  fieldBg: palette.surface,
};

// ---------------------------------------------------------------------------
// Fonts: the phone's or browser's own, nothing downloaded. On the web these
// are the landing page's lists: the first font installed on the visitor's
// machine wins (Iowan on Apple, Palatino on Windows, Georgia elsewhere).
// ---------------------------------------------------------------------------
export const fonts = {
  display: Platform.select({
    web: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
    ios: "Iowan Old Style",
    default: "serif",
  }),
  mono: Platform.select({
    web: "ui-monospace, 'Cascadia Code', 'SF Mono', Menlo, Consolas, monospace",
    ios: "Menlo",
    default: "monospace",
  }),
};

// Text styles. Plain objects rather than StyleSheet.create, so other styles
// can copy one and add to it: { ...typography.heading, marginTop: 8 }.
export const typography = {
  wordmark: { fontFamily: fonts.display, fontSize: 24, fontWeight: "700", letterSpacing: -0.5, color: palette.ink },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, fontWeight: "500", letterSpacing: -0.5, color: palette.ink },
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27, fontWeight: "500", letterSpacing: -0.2, color: palette.ink },
  subheading: { fontFamily: fonts.display, fontSize: 18, lineHeight: 23, fontWeight: "500", color: palette.ink },
  figure: { fontFamily: fonts.display, fontSize: 24, fontWeight: "500", fontVariant: ["tabular-nums"], color: palette.ink },
  body: { fontSize: 15, lineHeight: 22, color: palette.ink },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600", color: palette.ink },
  meta: { fontSize: 13, lineHeight: 18, color: palette.inkSoft },
  eyebrow: {
    fontFamily: fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: palette.inkSoft,
  },
  button: { fontSize: 15, fontWeight: "600" },
  tab: { fontSize: 12, fontWeight: "600" },
} satisfies Record<string, TextStyle>;

// ---------------------------------------------------------------------------
// Space, shape, size, depth
// ---------------------------------------------------------------------------
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 6, md: 12, lg: 16, pill: 999 } as const;
// Drawn sizes. Anything tappable gets at least `touch` (44 px) of tap area.
export const sizes = { touch: 44, action: 64, actionSmall: 48, icon: 40 } as const;
// The one shadow, for things that float above the page (dialogs, menus, toasts).
export const shadow = {
  float: { boxShadow: "0 12px 32px -12px rgba(27, 20, 24, 0.35)" },
} satisfies Record<string, ViewStyle>;

// Read by screen readers, invisible on screen (opacity doesn't hide text from them).
export const srOnly = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  opacity: 0,
} satisfies ViewStyle;

// ---------------------------------------------------------------------------
// Shared screen and form styles (login, save, the builder's name field…)
// ---------------------------------------------------------------------------
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.paper, paddingHorizontal: space.xl, justifyContent: "center" },
  centered: { flex: 1, backgroundColor: palette.paper, alignItems: "center", justifyContent: "center" },
  title: { ...typography.title, marginBottom: space.xs },
  subtitle: { ...typography.body, color: palette.inkSoft, marginBottom: space.xl },
  label: { ...typography.eyebrow, color: palette.ink, marginBottom: 6, marginTop: space.md },
  input: {
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: palette.ink,
  },
  button: {
    backgroundColor: palette.ink,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: space.xl,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { ...typography.button, color: palette.paper },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
  linkText: { ...typography.meta, fontSize: 14 },
  link: { color: palette.ink, fontSize: 14, fontWeight: "600", textDecorationLine: "underline" },
  error: { color: palette.danger, fontSize: 14, marginTop: space.md },
  info: { ...typography.meta, fontSize: 14, marginTop: space.md },
});
