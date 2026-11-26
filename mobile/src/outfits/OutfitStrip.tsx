// The builder's outfit strip: one small 2:3 frame per row, head to toe (Top,
// Full body, Layer, Bottom, Shoes, Accessories), so it's clear at a glance
// what's filled and what isn't. A filled frame shows the pick's photo (and
// "×3" for several accessories); an empty one is dashed; one ruled out by a
// pick (Bottom while a dress is picked) is faded. Tapping a frame jumps to
// its row. A frame pops as it fills; with "reduce motion" on, it doesn't.
import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors, radius, space, typography } from "../theme";
import { motion, nativeDriver, useReducedMotion } from "../ui/motion";
import { PhotoFrame } from "../ui/PhotoFrame";
import { SLOT_LABELS, type Slot, type SlotState } from "./builder";

const FRAME_W = 48;
const FRAME_H = 72;

export function OutfitStrip({ states, onJump }: { states: SlotState[]; onJump: (slot: Slot) => void }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.row}
      accessibilityLabel="Your outfit so far"
    >
      {states.map((state) => (
        <StripFrame key={state.slot} state={state} onPress={() => onJump(state.slot)} />
      ))}
    </ScrollView>
  );
}

function label(state: SlotState): string {
  return state.slot === "accessory" ? "Accessories" : SLOT_LABELS[state.slot];
}

function describe(state: SlotState): string {
  if (state.status === "filled") return `${label(state)}: ${state.items.map((p) => p.name).join(", ")}`;
  if (state.status === "excluded") {
    return `${label(state)}: not used with ${state.slot === "bottom" ? "a full-body piece" : "a bottom"}`;
  }
  return `${label(state)}: empty`;
}

function StripFrame({ state, onPress }: { state: SlotState; onPress: () => void }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const wasFilled = useRef(state.status === "filled");
  const first = state.items[0];

  // Pop when it becomes filled (or another accessory joins).
  useEffect(() => {
    const filled = state.status === "filled";
    if (filled && !wasFilled.current && !reduced) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.1, duration: 100, easing: motion.enter, useNativeDriver: nativeDriver }),
        Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: nativeDriver }),
      ]).start();
    }
    wasFilled.current = filled;
  }, [state.status, state.items.length, reduced, scale]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${describe(state)}. Go to this row.`}
      style={({ pressed }) => [s.slot, pressed && { opacity: 0.7 }]}
    >
      <Animated.View
        style={[
          s.frame,
          state.status !== "filled" && s.dashed,
          state.status === "excluded" && s.excluded,
          { transform: [{ scale }] },
        ]}
      >
        {first ? (
          <PhotoFrame uri={first.image_url} label={first.name} style={s.fill} compact />
        ) : (
          <Text style={s.plus} aria-hidden>
            {state.status === "excluded" ? "–" : "+"}
          </Text>
        )}
        {state.items.length > 1 && (
          <View style={s.count} aria-hidden>
            <Text style={s.countText}>×{state.items.length}</Text>
          </View>
        )}
      </Animated.View>
      <Text style={[s.caption, state.status === "filled" && s.captionOn]} numberOfLines={1}>
        {label(state)}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.lg },
  slot: { alignItems: "center", width: 64 },
  frame: {
    width: FRAME_W,
    height: FRAME_H,
    borderRadius: radius.sm,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.panel,
    alignItems: "center",
    justifyContent: "center",
  },
  dashed: { borderStyle: "dashed", borderColor: colors.inkSoft, backgroundColor: "transparent" },
  excluded: { opacity: 0.35 },
  fill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  plus: { fontSize: 20, color: colors.inkSoft },
  count: {
    position: "absolute",
    right: 2,
    bottom: 2,
    paddingHorizontal: 4,
    borderRadius: 6,
    backgroundColor: colors.accent,
  },
  countText: { fontSize: 10, fontWeight: "700", color: colors.accentInk },
  caption: { ...typography.eyebrow, fontSize: 9, letterSpacing: 1, marginTop: 4 },
  captionOn: { color: colors.ink },
});
