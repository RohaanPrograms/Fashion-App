// The wardrobe's filters: a "Filter" chip that opens a panel of on/off chips
// (Category, Type, Colour, Pattern), each with a count, built from what's in
// the wardrobe; and "Showing 7 of 23 · Clear". It only draws and reports
// taps; the rules are in src/wardrobe/filters.ts.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Product } from "../api/client";
import { colors, space, typography } from "../theme";
import { Chip } from "../ui/Chip";
import {
  FACETS,
  NO_WARDROBE_FILTER,
  activeCount,
  facetOptions,
  shownSummary,
  toggleValue,
  type WardrobeFilter,
} from "../wardrobe/filters";

type Props = {
  items: Product[];
  shown: number;
  filter: WardrobeFilter;
  onChange: (next: WardrobeFilter) => void;
};

export function WardrobeFilters({ items, shown, filter, onChange }: Props) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  const active = activeCount(filter);

  return (
    <View style={f.wrap}>
      <View style={f.bar}>
        <Chip
          label={active > 0 ? `Filter · ${active}` : "Filter"}
          selected={active > 0}
          expanded={open}
          onPress={() => setOpen((o) => !o)}
        />
        {active > 0 && (
          <View style={f.summary}>
            <Text style={f.summaryText}>{shownSummary(shown, items.length)}</Text>
            <Pressable onPress={() => onChange(NO_WARDROBE_FILTER)} accessibilityRole="button" hitSlop={8}>
              <Text style={f.clear}>Clear</Text>
            </Pressable>
          </View>
        )}
      </View>

      {open &&
        FACETS.map(({ key, label }) => {
          const options = facetOptions(items, key, filter);
          if (options.length === 0) return null;
          return (
            <View key={key} style={f.section}>
              <Text style={typography.eyebrow}>{label}</Text>
              {/* Wraps onto more lines: a wardrobe has few enough values to show them all. */}
              <View style={f.chips}>
                {options.map(({ value, count }) => (
                  <Chip
                    key={value}
                    label={`${value} · ${count}`}
                    accessibilityLabel={`${label}: ${value}, ${count} ${count === 1 ? "piece" : "pieces"}`}
                    selected={filter[key].includes(value)}
                    small
                    onPress={() => onChange(toggleValue(filter, key, value))}
                  />
                ))}
              </View>
            </View>
          );
        })}
    </View>
  );
}

const f = StyleSheet.create({
  wrap: { gap: space.md },
  bar: { flexDirection: "row", alignItems: "center", gap: space.md, flexWrap: "wrap" },
  summary: { flexDirection: "row", alignItems: "center", gap: space.sm },
  summaryText: { fontSize: 13, color: colors.ink },
  clear: { fontSize: 13, color: colors.ink, fontWeight: "600", textDecorationLine: "underline" },
  section: { gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
