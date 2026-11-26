// A "skeleton": a soft grey shape standing in for something still loading,
// drawn the same size as the real thing so nothing jumps when it arrives. It
// pulses gently; with "reduce motion" on, it holds still. Screens only show
// skeletons for loads that last over 200 ms (useDelayedFlag), never on a timer.
import { useEffect, useRef } from "react";
import { Animated, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius as radii } from "../theme";
import { motion, nativeDriver, useReducedMotion } from "./motion";

type Props = { width: DimensionValue; height: DimensionValue; radius?: number; style?: StyleProp<ViewStyle> };

export function Skeleton({ width, height, radius = radii.sm, style }: Props) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.5, duration: motion.pulse, easing: motion.exit, useNativeDriver: nativeDriver }),
        Animated.timing(pulse, { toValue: 1, duration: motion.pulse, easing: motion.enter, useNativeDriver: nativeDriver }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);

  return (
    <Animated.View
      aria-hidden
      style={[{ width, height, borderRadius: radius, backgroundColor: colors.panel }, style, { opacity: reduced ? 1 : pulse }]}
    />
  );
}
