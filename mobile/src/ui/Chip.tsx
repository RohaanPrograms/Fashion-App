// A pill-shaped button for filters (and later the currency choices). Two kinds:
//   - an on/off switch ("T-shirts"): a screen reader says "pressed" or not
//   - a category that opens a row of types ("Tops"): it says "expanded" or
//     "collapsed"; `selected` then means something inside is switched on
// Selected chips fill with ink, not pink: pink stays for likes and picks.
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, radius, space } from "../theme";
import { toggleState } from "./a11y";

type Props = {
  label: string;
  selected: boolean; // filled in
  onPress: () => void;
  expanded?: boolean; // given only for chips that open a row
  small?: boolean;
  accessibilityLabel?: string;
};

export function Chip({ label, selected, onPress, expanded, small = false, accessibilityLabel }: Props) {
  const [hovered, setHovered] = useState(false);
  const opensRow = expanded !== undefined;
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...(opensRow ? {} : toggleState(selected))}
      aria-expanded={opensRow ? expanded : undefined}
      style={({ pressed }) => [
        s.chip,
        small && s.small,
        hovered && !selected && s.hovered,
        expanded && !selected && s.open,
        selected && s.selected,
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.text, small && s.textSmall, selected && s.textSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.surface,
  },
  small: { paddingHorizontal: space.md, paddingVertical: 5 },
  hovered: { backgroundColor: colors.panel },
  // Open but nothing picked inside: a dark outline shows which category the
  // row of types underneath belongs to.
  open: { borderColor: colors.ink },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  pressed: { transform: [{ scale: 0.97 }] },
  text: { fontSize: 14, color: colors.ink },
  textSmall: { fontSize: 13 },
  textSelected: { color: colors.paper, fontWeight: "600" },
});
