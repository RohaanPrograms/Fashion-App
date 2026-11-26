// The three buttons under the feed card: ✕ (dislike), ↷ ("Not sure") and ♥
// (like). Big targets for the two real decisions, a smaller one for the
// in-between. Disabled while cards load, so a tap can't go nowhere. On a like
// (button, key or drag) the heart fills pink and pops; with "reduce motion"
// on it only fills. On a computer their tooltips name the keyboard shortcut.
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { sizes, space } from "../theme";
import { IconButton } from "../ui/IconButton";
import { motion, nativeDriver, useReducedMotion } from "../ui/motion";

type Props = {
  onDislike: () => void;
  onSkip: () => void;
  onLike: () => void;
  disabled?: boolean;
  likePulse?: number; // goes up by one on every like: the heart pops
};

export function ActionBar({ onDislike, onSkip, onLike, disabled = false, likePulse = 0 }: Props) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const [lit, setLit] = useState(false);

  useEffect(() => {
    if (likePulse === 0) return;
    setLit(true);
    const timer = setTimeout(() => setLit(false), 450);
    if (!reduced) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.18, duration: 110, easing: motion.enter, useNativeDriver: nativeDriver }),
        Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: nativeDriver }),
      ]).start();
    }
    return () => clearTimeout(timer);
  }, [likePulse]);

  return (
    <View style={s.bar}>
      <IconButton icon="close" label="Dislike" tooltip="Dislike (←)" size={sizes.action} onPress={onDislike} disabled={disabled} />
      <IconButton
        icon="arrow-redo-outline"
        label="Not sure: show me this again later"
        tooltip="Not sure (↓)"
        size={sizes.actionSmall}
        tone="soft"
        onPress={onSkip}
        disabled={disabled}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <IconButton
          icon={lit ? "heart" : "heart-outline"}
          label="Like"
          tooltip="Like (→)"
          size={sizes.action}
          tone="accent"
          filled={lit}
          onPress={onLike}
          disabled={disabled}
        />
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, paddingTop: space.md, paddingBottom: space.xs },
});
