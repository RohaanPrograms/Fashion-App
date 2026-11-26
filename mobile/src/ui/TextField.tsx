// A labelled text box: the label in small capitals, the box, and underneath
// either a quiet hint or, once something is wrong, the problem in red (read
// out by screen readers as it appears). Password boxes get an eye button to
// show or hide what's typed. The box's outline darkens while it has focus.
import { useState } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle } from "react-native";

import { colors, radius, space, typography } from "../theme";
import { IconButton } from "./IconButton";

type Props = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  error?: string | null;
  hint?: string | null;
  secure?: boolean; // a password: dots, with show/hide
};

// The outline shows focus here, so the browser's own focus ring on the inner
// text box is switched off (React Native's types don't list outlineStyle).
const NO_OUTLINE = { outlineStyle: "none" } as unknown as TextStyle;

export function TextField({ label, error, hint, secure = false, onFocus, onBlur, ...input }: Props) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.wrap}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.box, focused && s.focused, !!error && s.invalid]}>
        <TextInput
          {...input}
          style={[s.input, NO_OUTLINE]}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.inkSoft}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {secure && (
          <IconButton
            icon={hidden ? "eye-outline" : "eye-off-outline"}
            label={hidden ? "Show password" : "Hide password"}
            tooltipPlacement="above"
            tooltipAlign="end"
            tone="soft"
            size={34}
            onPress={() => setHidden((h) => !h)}
          />
        )}
      </View>
      {error ? (
        <Text style={s.error} role="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={s.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 6 },
  label: { ...typography.eyebrow, color: colors.ink },
  box: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingRight: space.xs,
  },
  focused: { borderColor: colors.ink },
  invalid: { borderColor: colors.danger },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  error: { color: colors.danger, fontSize: 13 },
  hint: { ...typography.meta },
});
