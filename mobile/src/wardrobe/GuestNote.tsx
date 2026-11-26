// One line for guests at the top of the Wardrobe: "Browsing as a guest · Save
// your wardrobe →". × hides it on this device (it's also in the ⋯ menu), so it
// reminds without nagging.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAuth } from "../auth/AuthContext";
import { colors, radius, space } from "../theme";
import { IconButton } from "../ui/IconButton";

const HIDDEN_KEY = "guest_note_hidden";

export function GuestNote() {
  const { user } = useAuth();
  const router = useRouter();
  // null until the saved choice has been read, so it never flashes up.
  const [hidden, setHidden] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_KEY)
      .then((v) => setHidden(v === "1"))
      .catch(() => setHidden(false));
  }, []);

  if (!user?.is_anonymous || hidden !== false) return null;
  return (
    <View style={s.row}>
      <Pressable
        onPress={() => router.push("/save")}
        accessibilityRole="link"
        style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }]}
      >
        <Text style={s.text}>
          Browsing as a guest · <Text style={s.strong}>Save your wardrobe →</Text>
        </Text>
      </Pressable>
      <IconButton
        icon="close"
        label="Hide this note"
        tooltip="Hide"
        tooltipPlacement="below"
        tooltipAlign="end"
        size={28}
        tone="soft"
        onPress={() => {
          setHidden(true);
          AsyncStorage.setItem(HIDDEN_KEY, "1").catch(() => {});
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.xs,
  },
  link: { flex: 1, paddingVertical: space.sm },
  text: { fontSize: 14, color: colors.inkSoft },
  strong: { color: colors.ink, fontWeight: "600" },
});
