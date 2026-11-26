// A short note in a soft box, for things worth knowing before acting
// ("Logging in switches to that account…", "Your session ended…").
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space } from "../theme";

export function Notice({ children }: { children: ReactNode }) {
  return (
    <View style={s.box} role="note">
      <Text style={s.text}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: space.md,
  },
  text: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
});
