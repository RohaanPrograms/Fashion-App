// The app's buttons, in six looks:
//   primary      ink: the main action on a screen ("Review set", "Log in")
//   accent       pink: rare, celebratory actions
//   secondary    outlined: the second choice ("Back to edit", "Edit")
//   ghost        just words: quiet actions
//   danger       red: the confirm button of a destructive dialog
//   quietDanger  red words, no fill ("Delete" on a set card)
// While `loading`, a small spinner replaces the words but the button keeps
// its size, so nothing jumps.
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius, space, typography } from "../theme";
import type { IconName } from "./IconButton";

export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger" | "quietDanger";

type Look = { bg: string; hover: string; border: string; text: string };

const LOOKS: Record<ButtonVariant, Look> = {
  primary: { bg: colors.ink, hover: colors.inkHover, border: colors.ink, text: colors.paper },
  accent: { bg: colors.accent, hover: colors.accentHover, border: colors.accent, text: colors.accentInk },
  secondary: { bg: "transparent", hover: colors.panel, border: colors.line, text: colors.ink },
  ghost: { bg: "transparent", hover: colors.panel, border: "transparent", text: colors.ink },
  danger: { bg: colors.danger, hover: colors.dangerHover, border: colors.danger, text: colors.dangerInk },
  quietDanger: { bg: "transparent", hover: colors.panel, border: "transparent", text: colors.danger },
};

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  accessibilityLabel,
  style,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const look = LOOKS[variant];
  const inactive = disabled || loading;
  const small = size === "sm";
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-disabled={inactive}
      aria-busy={loading}
      style={({ pressed }) => [
        s.base,
        small ? s.sm : s.md,
        { backgroundColor: look.bg, borderColor: look.border },
        hovered && !inactive && { backgroundColor: look.hover },
        pressed && !inactive && s.pressed,
        disabled && s.disabled,
        style,
      ]}
    >
      <View style={[s.content, loading && s.hidden]}>
        {icon && <Ionicons name={icon} size={small ? 16 : 18} color={look.text} />}
        <Text style={[typography.button, small && s.textSmall, { color: look.text }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {loading && <ActivityIndicator style={StyleSheet.absoluteFill} size="small" color={look.text} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  md: { minHeight: 48, paddingHorizontal: space.xl, paddingVertical: 12 },
  sm: { minHeight: 36, paddingHorizontal: space.lg, paddingVertical: 7 },
  content: { flexDirection: "row", alignItems: "center", gap: space.sm },
  hidden: { opacity: 0 },
  textSmall: { fontSize: 14 },
  pressed: { transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
});
