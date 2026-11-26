// A round button holding just an icon: the feed's ✕ ↷ ♥ and ⓘ, and later the
// wardrobe's × and ⋯. An icon alone can't tell a screen reader what it does,
// so `label` is required; it's read aloud (and, later, shown as a tooltip
// when the mouse rests on the button).
//
// Hover is tracked with onHoverIn / onHoverOut, which only a mouse fires.
// Pressing shrinks the button slightly, so a tap feels answered.
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";

import { colors, sizes } from "../theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

// ink: ordinary. accent: the like button. soft: the quieter "Not sure".
// onPhoto: sits on a photo (a pale disc, so it shows on any garment).
type Tone = "ink" | "accent" | "soft" | "onPhoto";

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number; // drawn diameter in px
  tone?: Tone;
  filled?: boolean; // the "on" look, e.g. the ⓘ while its panel is open
  expanded?: boolean; // for buttons that open something: open or closed, for screen readers
  disabled?: boolean;
};

type ToneColours = { border: string; background: string; hover: string; fill: string; icon: string; iconFilled: string };

const TONES: Record<Tone, ToneColours> = {
  ink: { border: colors.line, background: colors.surface, hover: colors.panel, fill: colors.ink, icon: colors.ink, iconFilled: colors.paper },
  accent: { border: colors.accent, background: colors.surface, hover: colors.panel, fill: colors.accent, icon: colors.accent, iconFilled: colors.accentInk },
  soft: { border: colors.line, background: colors.surface, hover: colors.panel, fill: colors.inkSoft, icon: colors.inkSoft, iconFilled: colors.paper },
  onPhoto: { border: "transparent", background: colors.veil, hover: colors.surface, fill: colors.ink, icon: colors.ink, iconFilled: colors.paper },
};

export function IconButton({
  icon,
  label,
  onPress,
  size = sizes.icon,
  tone = "ink",
  filled = false,
  expanded,
  disabled = false,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const t = TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      hitSlop={Math.max(0, (sizes.touch - size) / 2)}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-expanded={expanded}
      aria-disabled={disabled}
      style={({ pressed }) => [
        s.base,
        { width: size, height: size, borderRadius: size / 2, borderColor: t.border, backgroundColor: t.background },
        hovered && !disabled && { backgroundColor: t.hover },
        filled && { backgroundColor: t.fill, borderColor: t.fill },
        pressed && !disabled && s.pressed,
        disabled && s.disabled,
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.45)} color={filled ? t.iconFilled : t.icon} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  pressed: { transform: [{ scale: 0.94 }] },
  disabled: { opacity: 0.4 },
});
