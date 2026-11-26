// A garment photo that copes with failure. While it loads, the frame shows
// the soft panel colour; then the photo fades in. If it can't be loaded, the
// frame says so and offers Retry, instead of staying an empty box (you
// shouldn't be asked to like something you can't see). The frame fills
// whatever box it's given; the caller sets the size and corners.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, space } from "../theme";
import { motion, useReducedMotion } from "./motion";

type Props = {
  uri: string | null;
  label: string; // what the photo shows, for screen readers
  style?: StyleProp<ViewStyle>;
  compact?: boolean; // small tiles: icon and Retry only
};

export function PhotoFrame({ uri, label, style, compact = false }: Props) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // A different photo starts fresh.
  useEffect(() => {
    setFailed(false);
    setAttempt(0);
  }, [uri]);

  // A retry asks again with a slightly different address, so the browser
  // doesn't just hand back its memory of the failure.
  const source = uri && attempt > 0 ? `${uri}${uri.includes("?") ? "&" : "?"}retry=${attempt}` : uri;

  return (
    <View style={[s.frame, style]}>
      {source && !failed ? (
        // pointerEvents "none": dragging a photo never starts the browser's own image drag.
        <View style={s.fill} pointerEvents="none">
          <Image
            source={source}
            style={s.fill}
            contentFit="cover"
            transition={reduced ? 0 : motion.base}
            accessibilityLabel={label}
            onError={() => setFailed(true)}
          />
        </View>
      ) : (
        <View style={[s.fill, s.fallback]} role={uri ? "alert" : undefined}>
          <Ionicons name="image-outline" size={compact ? 18 : 24} color={colors.inkSoft} />
          {!compact && <Text style={s.text}>{uri ? "Photo didn't load" : "No photo"}</Text>}
          {uri && (
            <Pressable
              onPress={() => {
                setFailed(false);
                setAttempt((a) => a + 1);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Retry loading the photo of ${label}`}
              hitSlop={8}
              style={({ pressed }) => [s.retry, pressed && { opacity: 0.6 }]}
            >
              <Text style={s.retryText}>Retry</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { backgroundColor: colors.panel, overflow: "hidden" },
  fill: { width: "100%", height: "100%" },
  fallback: { alignItems: "center", justifyContent: "center", gap: space.xs, padding: space.sm },
  text: { color: colors.inkSoft, fontSize: 13, textAlign: "center" },
  retry: { paddingHorizontal: space.sm, paddingVertical: 2 },
  retryText: { color: colors.ink, fontSize: 13, fontWeight: "600", textDecorationLine: "underline" },
});
