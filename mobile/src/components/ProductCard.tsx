// One swipe card: the photo in an exact 2:3 frame (as big as fits), a small
// ⓘ in its corner, then TYPE · BRAND and the price, and the name. The ✕ ↷ ♥
// buttons live in the feed's ActionBar underneath, so the card itself can be
// dragged and fly away while the buttons stay put.
//
// Deliberately "presentational": it only draws what it's given and reports
// taps. It knows nothing about the network, batches or gestures.
import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import type { Product } from "../api/client";
import { usePriceFormatter } from "../currencyStore";
import { INFO_BLOCK, INFO_GAP, cardPhotoSize } from "../feed/cardLayout";
import { colors, radius, space, typography } from "../theme";
import { IconButton } from "../ui/IconButton";
import { PhotoFrame } from "../ui/PhotoFrame";

type Props = {
  product: Product;
  space: { width: number; height: number }; // measured by the feed screen
  onToggleWhy?: () => void;
  whyOpen?: boolean;
  overlay?: ReactNode; // drawn on the photo (the LIKE / NOPE stamps while dragging)
  // How visible the text is (0 to 1): the card underneath in the stack fades
  // its words in as the top card is pulled away. Fully visible if not given.
  textOpacity?: Animated.AnimatedInterpolation<number> | Animated.Value | null;
  children?: ReactNode; // the ⓘ panel, drawn over the photo when open
};

export function ProductCard({ product, space: area, onToggleWhy, whyOpen = false, overlay, textOpacity, children }: Props) {
  const price = usePriceFormatter(); // in the chosen currency, "≈" if converted
  const photo = cardPhotoSize(area);
  if (photo.height <= 0) return null; // not measured yet
  const eyebrow = [product.type, product.brand].filter(Boolean).join(" · ");

  return (
    <View style={[s.card, { width: photo.width }]}>
      <View style={[s.photoBox, photo]}>
        <PhotoFrame uri={product.image_url} label={product.name} style={StyleSheet.absoluteFill} />
        {overlay}
        {whyOpen && children}
        {onToggleWhy && (
          <View style={s.whyButton}>
            <IconButton
              icon="information"
              label="About this piece, and why you're seeing it"
              tooltip="Details (I)"
              tooltipPlacement="below"
              tooltipAlign="end"
              tone="onPhoto"
              size={36}
              filled={whyOpen}
              expanded={whyOpen}
              onPress={onToggleWhy}
            />
          </View>
        )}
      </View>

      <Animated.View style={[s.info, textOpacity ? { opacity: textOpacity } : null]}>
        <View style={s.eyebrowRow}>
          <Text style={[typography.eyebrow, s.eyebrow]} numberOfLines={1}>
            {eyebrow}
          </Text>
          <Text style={typography.bodyStrong}>{price(product.price, product.currency)}</Text>
        </View>
        <Text style={typography.heading} numberOfLines={2}>
          {product.name}
        </Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  // Paper behind the whole card, so the card underneath it in the stack
  // never shows through while this one is dragged aside.
  card: { backgroundColor: colors.paper },
  photoBox: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.panel },
  whyButton: { position: "absolute", top: 10, right: 10 },
  info: { marginTop: INFO_GAP, height: INFO_BLOCK, gap: 2 },
  eyebrowRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
  eyebrow: { flexShrink: 1 },
});
