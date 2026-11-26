// A 0 → 1 value that runs once when a component appears, for fading (and
// gently scaling) dialogs and menus in. With "reduce motion" on it starts at
// 1: no animation.
//
// Why dialogs and menus animate themselves instead of using React Native's
// Modal animation: in a browser, React Native Web hides a closed Modal only
// once the browser reports its closing fade has finished. If that report is
// ever missed, or the animation type changes while a modal is closing (it
// does whenever the reduce-motion setting changes), the closed modal stays on
// the page as an invisible layer that swallows every tap. So our modals use
// animationType "none", which is removed the moment it closes, and fade in
// with this instead.
import { useEffect, useRef } from "react";
import { Animated } from "react-native";

import { motion, nativeDriver, useReducedMotion } from "./motion";

export function useEntrance(): Animated.Value {
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      shown.setValue(1);
      return;
    }
    Animated.timing(shown, { toValue: 1, duration: motion.base, easing: motion.enter, useNativeDriver: nativeDriver }).start();
  }, [reduced, shown]);
  return shown;
}
