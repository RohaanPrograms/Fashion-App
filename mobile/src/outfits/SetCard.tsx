// A saved set on the Sets tab, laid out like an outfit board: the pieces'
// photos head to toe (scrolling sideways past five) with their row under
// each, then the set's name, how many pieces, the total, and Edit / Delete.
import { ScrollView, StyleSheet, Text, View } from "react-native";

import type { Outfit } from "../api/client";
import { usePriceFormatter } from "../currencyStore";
import { colors, radius, space, typography } from "../theme";
import { Button } from "../ui/Button";
import { PhotoFrame } from "../ui/PhotoFrame";
import { Skeleton } from "../ui/Skeleton";
import { SLOT_LABELS, type Slot } from "./builder";

export const THUMB_W = 64;
export const THUMB_H = 96;

type Props = { outfit: Outfit; onEdit: () => void; onDelete: () => void };

export function SetCard({ outfit, onEdit, onDelete }: Props) {
  const price = usePriceFormatter();
  const count = outfit.items.length;
  return (
    <View style={s.card}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.board}>
        {outfit.items.map(({ product, slot }) => (
          <View key={product.id} style={s.piece}>
            <PhotoFrame uri={product.image_url} label={product.name} style={s.thumb} compact />
            <Text style={s.slot} numberOfLines={1}>
              {SLOT_LABELS[slot as Slot] ?? slot}
            </Text>
          </View>
        ))}
      </ScrollView>
      <View style={s.footer}>
        <View style={s.words}>
          <Text style={typography.subheading} numberOfLines={1}>
            {outfit.name}
          </Text>
          <Text style={typography.eyebrow}>
            {count} {count === 1 ? "piece" : "pieces"}
          </Text>
        </View>
        <Text style={s.total}>{outfit.total_price === null ? "—" : price(outfit.total_price, outfit.currency)}</Text>
      </View>
      <View style={s.actions}>
        <Button
          label="Edit"
          icon="create-outline"
          variant="secondary"
          size="sm"
          onPress={onEdit}
          accessibilityLabel={`Edit the set ${outfit.name}`}
        />
        <Button
          label="Delete"
          icon="trash-outline"
          variant="quietDanger"
          size="sm"
          onPress={onDelete}
          accessibilityLabel={`Delete the set ${outfit.name}`}
        />
      </View>
    </View>
  );
}

/** The card's shape while sets load. */
export function SetCardSkeleton() {
  return (
    <View style={s.card} aria-hidden>
      <View style={s.board}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={THUMB_W} height={THUMB_H} radius={radius.sm} />
        ))}
      </View>
      <Skeleton width={160} height={18} style={{ marginTop: space.md }} />
      <Skeleton width={70} height={10} style={{ marginTop: space.sm }} />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: space.lg,
    gap: space.md,
  },
  board: { flexDirection: "row", gap: space.sm },
  piece: { width: THUMB_W, alignItems: "center" },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: radius.sm },
  slot: { ...typography.eyebrow, fontSize: 9, letterSpacing: 1, marginTop: 4 },
  footer: { flexDirection: "row", alignItems: "flex-end", gap: space.md },
  words: { flex: 1, gap: 2 },
  total: { ...typography.figure, fontSize: 20 },
  actions: { flexDirection: "row", gap: space.sm },
});
