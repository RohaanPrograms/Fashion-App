// Toasts: small dark messages near the bottom of the screen that go away by
// themselves ("Set saved", "Removed Tilda tank · Undo", "That swipe didn't
// save · Retry"). Any screen can show one:
//   const toast = useToast();
//   toast.show({ kind: "success", message: "Set saved" });
// The rules (no repeats, at most three, how long) are in toastQueue.ts; this
// file draws them. They slide up and fade in, fade out, can be closed with ×,
// and screen readers announce them.
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow, space } from "../../theme";
import { motion, nativeDriver, useReducedMotion } from "../motion";
import { dismiss, enqueue, type QueuedToast, type ToastInput } from "./toastQueue";

type ToastApi = { show: (toast: ToastInput) => void; setLift: (px: number) => void };

const ToastContext = createContext<ToastApi | null>(null);

// Toasts sit just above the tab bar (58 px tall, plus a phone's home-indicator strip).
const ABOVE_TAB_BAR = 58 + 14;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<QueuedToast[]>([]);
  const [lift, setLift] = useState(0); // extra height the open screen asked for (useToastOffset)
  const nextId = useRef(1);
  const insets = useSafeAreaInsets();

  const show = useCallback((toast: ToastInput) => {
    setQueue((q) => enqueue(q, toast, Date.now(), nextId.current++));
  }, []);
  const remove = useCallback((id: number) => setQueue((q) => dismiss(q, id)), []);
  const api = useMemo(() => ({ show, setLift }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <View pointerEvents="box-none" style={[s.viewport, { bottom: ABOVE_TAB_BAR + insets.bottom + lift }]}>
        {queue.map((toast) => (
          <ToastView key={toast.id} toast={toast} onDone={remove} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): Pick<ToastApi, "show"> {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside <ToastProvider>");
  return api;
}

/** While this screen is open, lift toasts `px` higher: the feed lifts them
 *  above its ✕ ↷ ♥ buttons, so a toast never covers them. */
export function useToastOffset(px: number) {
  const api = useContext(ToastContext);
  useFocusEffect(
    useCallback(() => {
      api?.setLift(px);
      return () => api?.setLift(0);
    }, [api, px])
  );
}

const ICONS = {
  success: { name: "checkmark-circle", color: colors.successOnDark },
  error: { name: "alert-circle", color: colors.dangerOnDark },
  info: { name: "information-circle", color: colors.paperSoft },
} as const;

function ToastView({ toast, onDone }: { toast: QueuedToast; onDone: (id: number) => void }) {
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(0)).current; // 0 hidden … 1 fully in
  const leaving = useRef(false);

  // In: fade and rise 8 px. Out: fade. With reduced motion, fades only.
  const appear = useCallback(() => {
    Animated.timing(shown, { toValue: 1, duration: motion.base, easing: motion.enter, useNativeDriver: nativeDriver }).start();
  }, [shown]);
  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(shown, { toValue: 0, duration: motion.fast, easing: motion.exit, useNativeDriver: nativeDriver }).start(
      ({ finished }) => finished && onDone(toast.id)
    );
  }, [shown, onDone, toast.id]);

  useEffect(appear, [appear]);

  // Leave when its time is up. A repeat of the same message moves expiresAt
  // later, which restarts this timer (and brings it back if it was fading).
  useEffect(() => {
    if (leaving.current) {
      leaving.current = false;
      appear();
    }
    const timer = setTimeout(leave, Math.max(0, toast.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [toast.expiresAt, leave, appear]);

  const icon = ICONS[toast.kind];
  const rise = shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <Animated.View
      style={[s.toast, shadow.float, { opacity: shown }, !reduced && { transform: [{ translateY: rise }] }]}
      role={toast.kind === "error" ? "alert" : "status"}
      accessibilityLiveRegion={toast.kind === "error" ? "assertive" : "polite"}
    >
      <Ionicons name={icon.name} size={20} color={icon.color} />
      <Text style={s.message}>{toast.message}</Text>
      {toast.action && (
        <Pressable
          onPress={() => {
            toast.action?.onPress();
            leave();
          }}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => [s.action, pressed && s.pressed]}
        >
          <Text style={s.actionText}>{toast.action.label}</Text>
        </Pressable>
      )}
      <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8} style={s.close}>
        <Ionicons name="close" size={18} color={colors.paperSoft} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  viewport: { position: "absolute", left: space.lg, right: space.lg, alignItems: "center", gap: space.sm, zIndex: 50 },
  toast: {
    width: "100%",
    maxWidth: 420,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingLeft: 14,
    paddingRight: space.sm,
  },
  message: { flex: 1, color: colors.paper, fontSize: 14, lineHeight: 20 },
  action: { paddingHorizontal: space.sm, paddingVertical: 6, borderRadius: radius.sm },
  actionText: { color: colors.accentOnDark, fontSize: 14, fontWeight: "700" },
  pressed: { opacity: 0.7 },
  close: { padding: 6 },
});
