// One swipe card: the photo in an exact 2:3 frame (as big as fits), a small
// ⓘ in its corner, then TYPE · BRAND and the price, the name, and the
// buttons: ✕ (dislike), ↷ ("Not sure"), ♥ (like).
//
// Deliberately "presentational": it only draws what it's given and reports
// taps through onLike / onDislike / onSkip / onToggleWhy. It knows nothing
// about the network or batches, so a drag gesture can wrap it and call the
// same callbacks.
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

import type { Product } from "../api/client";
import { usePriceFormatter } from "../currencyStore";
import { fitPhoto } from "../feed/photoSize";
import { colors, radius, sizes, space, typography } from "../theme";
import { IconButton } from "../ui/IconButton";

type Props = {
  product: Product;
  onLike: () => void;
  onDislike: () => void;
  onSkip?: () => void; // "Not sure": back in a while, no effect on taste
  onToggleWhy?: () => void;
  whyOpen?: boolean;
  children?: ReactNode; // the ⓘ panel, drawn over the photo when open
};

// The photos are 400 x 600; a little larger than that still looks sharp.
const MAX_CARD_WIDTH = 420;
// Height of everything under the photo: the type/price line and two lines of
// name (90 px), and the buttons with the gap above them (80 px), plus a
// little slack. The photo gets what's left.
const CARD_CHROME = 176;

export function ProductCard({ product, onLike, onDislike, onSkip, onToggleWhy, whyOpen = false, children }: Props) {
  const price = usePriceFormatter(); // in the chosen currency, "≈" if converted
  // The space the card may fill, measured once the screen is laid out. The
  // photo takes the largest 2:3 box that leaves room for the text and buttons,
  // and the three are centred together, so on a tall screen (a tablet) they
  // stay one group instead of the photo floating away from its name.
  const [area, setArea] = useState({ width: 0, height: 0 });
  const photo = fitPhoto(Math.min(area.width, MAX_CARD_WIDTH), area.height - CARD_CHROME);
  const eyebrow = [product.type, product.brand].filter(Boolean).join(" · ");

  function measure(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setArea((a) => (a.width === width && a.height === height ? a : { width, height }));
  }

  return (
    <View style={card.wrap} onLayout={measure}>
      {photo.height > 0 && (
        <View style={[card.photoBox, photo]}>
          {product.image_url ? (
            <Image
              source={product.image_url}
              style={card.photo}
              contentFit="cover"
              transition={200}
              accessibilityLabel={product.name}
            />
          ) : (
            <View style={[card.photo, card.noPhoto]}>
              <Text style={typography.meta}>No photo</Text>
            </View>
          )}
          {whyOpen && children}
          {onToggleWhy && (
            <View style={card.whyButton}>
              <IconButton
                icon="information"
                label="About this piece, and why you're seeing it"
                tone="onPhoto"
                size={36}
                filled={whyOpen}
                expanded={whyOpen}
                onPress={onToggleWhy}
              />
            </View>
          )}
        </View>
      )}

      <View style={[card.info, photo.width > 0 && { width: photo.width }]}>
        <View style={card.eyebrowRow}>
          <Text style={[typography.eyebrow, card.eyebrow]} numberOfLines={1}>
            {eyebrow}
          </Text>
          <Text style={typography.bodyStrong}>{price(product.price, product.currency)}</Text>
        </View>
        <Text style={[typography.heading, card.name]} numberOfLines={2}>
          {product.name}
        </Text>
      </View>

      <View style={card.buttons}>
        <IconButton icon="close" label="Dislike" size={sizes.action} onPress={onDislike} />
        {onSkip && (
          <IconButton
            icon="arrow-redo-outline"
            label="Not sure: show me this again later"
            size={sizes.actionSmall}
            tone="soft"
            onPress={onSkip}
          />
        )}
        <IconButton icon="heart-outline" label="Like" size={sizes.action} tone="accent" onPress={onLike} />
      </View>
    </View>
  );
}

const card = StyleSheet.create({
  // Fills the space the feed gives it (that's what gets measured); the photo,
  // text and buttons sit centred inside it as one group.
  wrap: { flex: 1, width: "100%", alignItems: "center", justifyContent: "center" },
  photoBox: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.panel },
  photo: { width: "100%", height: "100%" },
  noPhoto: { alignItems: "center", justifyContent: "center" },
  whyButton: { position: "absolute", top: 10, right: 10 },
  info: { alignSelf: "center", width: "100%", maxWidth: MAX_CARD_WIDTH, marginTop: space.md, gap: 2 },
  eyebrowRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
  eyebrow: { flexShrink: 1 },
  // Two lines kept for every name, so the photo doesn't resize from card to card.
  name: { minHeight: typography.heading.lineHeight * 2 },
  buttons: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, marginTop: space.lg },
});
