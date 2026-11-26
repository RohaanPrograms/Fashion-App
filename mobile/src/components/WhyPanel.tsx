// The ⓘ panel, drawn over the bottom of the card's photo: what the garment
// is, then why the model put it in your feed. Labels follow the landing
// page's style: small capitals after a short pink rule. It rises 12 px as it
// fades in; with "reduce motion" on, it only fades.
import { useEffect, useRef } from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";

import type { Product, Reason } from "../api/client";
import { aboutPiece, explainReason } from "../feed/reason";
import { colors, radius, space, typography } from "../theme";
import { motion, nativeDriver, useReducedMotion } from "../ui/motion";

type Props = { product: Product; reason: Reason; likesNeeded: number };

export function WhyPanel({ product, reason, likesNeeded }: Props) {
  const about = aboutPiece(product);
  const why = explainReason(reason, likesNeeded);
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: motion.base, easing: motion.enter, useNativeDriver: nativeDriver }).start();
  }, [shown]);
  const rise = shown.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Animated.View
      style={[s.panel, { opacity: shown }, !reduced && { transform: [{ translateY: rise }] }]}
      accessibilityLiveRegion="polite"
    >
      {/* Scrolls if a long description doesn't fit over a short photo. */}
      <ScrollView contentContainerStyle={s.content}>
        <Label>About this piece</Label>
        {about.facts !== "" && <Text style={s.headline}>{about.facts}</Text>}
        {about.description && <Text style={s.detail}>{about.description}</Text>}

        <View style={s.divider} />

        <Label>Why you're seeing this</Label>
        <Text style={s.headline}>{why.headline}</Text>
        <Text style={s.detail}>{why.detail}</Text>
      </ScrollView>
    </Animated.View>
  );
}

function Label({ children }: { children: string }) {
  return (
    <View style={s.labelRow}>
      <View style={s.rule} />
      <Text style={s.label}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  panel: {
    position: "absolute",
    left: space.md,
    right: space.md,
    bottom: space.md,
    maxHeight: "85%",
    backgroundColor: colors.panelScrim,
    borderRadius: radius.md,
  },
  content: { padding: space.lg, gap: 6 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  rule: { width: 18, height: 1, backgroundColor: colors.accentOnDark },
  label: { ...typography.eyebrow, color: colors.paperSoft },
  headline: { ...typography.subheading, color: colors.paper },
  detail: { fontSize: 14, lineHeight: 20, color: colors.paperSoft },
  divider: { height: 1, backgroundColor: colors.lineOnDark, marginVertical: 6 },
});
