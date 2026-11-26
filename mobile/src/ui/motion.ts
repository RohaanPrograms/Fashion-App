// How the app moves: shared timings, and whether to move at all.
//
// "Reduce motion" is a phone and browser setting for people who find
// animation dizzying or distracting. React Native reads it through
// AccessibilityInfo (in a browser, that's the prefers-reduced-motion
// setting). When it's on, the app changes things instantly or with a short
// fade instead of moving them.
import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Easing, Platform } from "react-native";

export const motion = {
  fast: 120, // press and hover
  base: 200, // toasts, panels, cross-fades
  slow: 260, // a card flying off
  pulse: 900, // half of one pulse of a skeleton or the start-up dots
  enter: Easing.out(Easing.cubic), // arriving: quick, then settling
  exit: Easing.in(Easing.cubic), // leaving: gentle, then quick
};

// Animations can run on the phone's native side; browsers have no such thing.
export const nativeDriver = Platform.OS !== "web";

// One listener for the whole app, kept for its lifetime. React Native Web
// files listeners under their function's text, so several components each
// adding and removing their own could remove the wrong one.
let reduced = false;
let started = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === reduced) return;
  reduced = next;
  listeners.forEach((listener) => listener());
}

function start() {
  if (started) return;
  started = true;
  AccessibilityInfo.isReduceMotionEnabled().then(set, () => {});
  AccessibilityInfo.addEventListener("reduceMotionChanged", set);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** true while the device or browser asks for reduced motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => reduced, () => false);
}
