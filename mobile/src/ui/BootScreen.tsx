// What shows while the app finds or makes a session: the wordmark and three
// softly pulsing dots, instead of a spinner. With "reduce motion" on, the
// dots hold still.
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { colors, space, typography } from "../theme";
import { motion, nativeDriver, useReducedMotion } from "./motion";
import { Wordmark } from "./Wordmark";

export function BootScreen({ message = "Getting your feed ready" }: { message?: string }) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: motion.pulse, easing: motion.enter, useNativeDriver: nativeDriver }),
        Animated.timing(pulse, { toValue: 0, duration: motion.pulse, easing: motion.exit, useNativeDriver: nativeDriver }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);

  // The middle dot pulses against the outer two, so the row seems to ripple.
  const outer = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const middle = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] });

  return (
    <View style={s.screen} accessibilityRole="progressbar" aria-busy aria-label={message}>
      <Wordmark size={32} />
      <View style={s.dots}>
        {[outer, middle, outer].map((opacity, i) => (
          <Animated.View key={i} style={[s.dot, { opacity: reduced ? 1 : opacity }]} />
        ))}
      </View>
      <Text style={typography.eyebrow}>{message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, backgroundColor: colors.paper },
  dots: { flexDirection: "row", gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
