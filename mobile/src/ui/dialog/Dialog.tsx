// A dialog: a card in the middle of a dimmed screen, for decisions that need
// a moment's thought (Start over? Delete this set? Discard your picks?) or a
// short list of choices (currency). Built on React Native's Modal, which in a
// browser keeps keyboard focus inside the dialog, closes on Escape (that's
// onRequestClose), and afterwards puts focus back on whatever opened it.
import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, shadow, space, typography } from "../../theme";
import { useReducedMotion } from "../motion";
import { useOverlay } from "../overlays";

type Props = {
  visible: boolean;
  onRequestClose: () => void; // Escape, tapping outside, or Android's back button
  title: string;
  children?: ReactNode;
  footer?: ReactNode; // the buttons
};

export function Dialog({ visible, onRequestClose, title, children, footer }: Props) {
  const reduced = useReducedMotion();
  useOverlay(visible);
  return (
    <Modal visible={visible} transparent animationType={reduced ? "none" : "fade"} onRequestClose={onRequestClose}>
      <View style={s.screen}>
        <View style={[s.card, shadow.float]} role="dialog" aria-modal aria-label={title}>
          <Text style={typography.heading} accessibilityRole="header">
            {title}
          </Text>
          {children}
          {footer && <View style={s.footer}>{footer}</View>}
        </View>
        {/* Tapping outside the card cancels. It comes after the card in the
            page, so keyboard focus starts on the card's first button; zIndex
            draws it behind the card. */}
        <Pressable style={s.backdrop} onPress={onRequestClose} focusable={false} aria-hidden />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.scrim, zIndex: 0 },
  card: {
    zIndex: 1,
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
  },
  footer: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: space.sm, marginTop: space.sm },
});
