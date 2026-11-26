// The filter buttons above the feed.
//
// Row 1, categories: tapping one opens its garment types in row 2. A category
// with something switched on is filled in and shows a count ("Tops · 2").
// "All" switches everything off.
// Row 2, types: on/off switches; several can be on, across categories.
//
// Like ProductCard, it only draws and reports taps; the rules for what each
// tap does are in src/feed/filters.ts. Each row scrolls sideways when it's
// wider than the screen.
import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import type { CategoryOption } from "../api/client";
import { NO_PICKS, picksIn, togglePick, type Picks } from "../feed/filters";
import { space } from "../theme";
import { Chip } from "../ui/Chip";

type Props = {
  options: CategoryOption[];
  picks: Picks;
  onChange: (next: Picks) => void;
};

export function FilterBar({ options, picks, onChange }: Props) {
  // Which category's types are showing in row 2. Only affects the buttons,
  // not the feed, so it lives here rather than in useFeed.
  const [open, setOpen] = useState<string | null>(null);
  if (options.length === 0) return null;
  const category = options.find((c) => c.key === open);

  function clear() {
    setOpen(null);
    onChange(NO_PICKS);
  }

  return (
    <View>
      <Row>
        <Chip label="All" selected={picks.length === 0} onPress={clear} />
        {options.map((c) => {
          const count = picksIn(picks, c.key);
          return (
            <Chip
              key={c.key}
              label={count > 0 ? `${c.label} · ${count}` : c.label}
              accessibilityLabel={count > 0 ? `${c.label}, ${count} switched on` : c.label}
              selected={count > 0}
              expanded={open === c.key}
              onPress={() => setOpen(open === c.key ? null : c.key)}
            />
          );
        })}
      </Row>
      {category && (
        <Row>
          <Chip
            label={`All ${category.label.toLowerCase()}`}
            selected={picks.includes(category.key)}
            small
            onPress={() => onChange(togglePick(picks, category.key))}
          />
          {category.types.map((t) => {
            const pick = `${category.key}:${t.key}`;
            return (
              <Chip
                key={pick}
                label={t.label}
                selected={picks.includes(pick)}
                small
                onPress={() => onChange(togglePick(picks, pick))}
              />
            );
          })}
        </Row>
      )}
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bar.row} contentContainerStyle={bar.rowContent}>
      {children}
    </ScrollView>
  );
}

const bar = StyleSheet.create({
  row: { flexGrow: 0, marginTop: space.sm },
  rowContent: { gap: space.sm, paddingHorizontal: 2 },
});
