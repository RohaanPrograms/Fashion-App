// A small garment tile: the 2:3 photo, the name, then type · price. Used by
// the Wardrobe grid and the set builder.
//   onPress   makes it a pick-able tile (the builder); `selected` then draws a
//             pink ring and a tick, and a screen reader hears "pressed"
//   onRemove  adds a small × on the photo's corner (the Wardrobe)
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Product } from "../api/client";
import { usePriceFormatter } from "../currencyStore";
import { colors, radius } from "../theme";
import { toggleState } from "../ui/a11y";
import { IconButton } from "../ui/IconButton";
import { PhotoFrame } from "../ui/PhotoFrame";

type Props = {
  product: Product;
  width: number;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
};

export function ProductTile({ product, width, selected = false, onPress, onRemove }: Props) {
  const price = usePriceFormatter();
  const [hovered, setHovered] = useState(false);
  const meta = [product.type, price(product.price, product.currency)].filter(Boolean).join(" · ");

  const body = (
    <View style={{ width }}>
      <View
        style={[
          t.photoBox,
          { width, height: Math.round(width * 1.5) },
          hovered && !selected && t.hovered,
          selected && t.selected,
        ]}
      >
        <PhotoFrame uri={product.image_url} label={product.name} style={t.fill} compact={width < 140} />
        {selected && (
          <View style={t.tick} aria-hidden>
            <Ionicons name="checkmark" size={14} color={colors.accentInk} />
          </View>
        )}
      </View>
      <Text style={t.name} numberOfLines={1}>
        {product.name}
      </Text>
      <Text style={t.meta} numberOfLines={1}>
        {meta}
      </Text>
    </View>
  );

  return (
    <View style={{ width }}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          accessibilityRole="button"
          accessibilityLabel={`${product.name}${meta ? `, ${meta}` : ""}`}
          {...toggleState(selected)}
          style={({ pressed }) => pressed && t.pressed}
        >
          {body}
        </Pressable>
      ) : (
        body
      )}
      {onRemove && (
        <View style={t.remove}>
          <IconButton
            icon="close"
            label={`Remove ${product.name}`}
            tooltip="Remove"
            tooltipPlacement="below"
            tooltipAlign="end"
            tone="onPhoto"
            size={30}
            onPress={onRemove}
          />
        </View>
      )}
    </View>
  );
}

const t = StyleSheet.create({
  photoBox: { borderRadius: radius.md, overflow: "hidden", borderWidth: 2, borderColor: "transparent" },
  fill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  hovered: { borderColor: colors.line },
  selected: { borderColor: colors.accent },
  pressed: { transform: [{ scale: 0.98 }] },
  tick: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  remove: { position: "absolute", top: 6, right: 6 },
  name: { fontSize: 13, color: colors.ink, marginTop: 6 },
  meta: { fontSize: 12, color: colors.inkSoft, marginTop: 1 },
});
