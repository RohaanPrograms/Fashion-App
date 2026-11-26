// Everything you liked, in a grid. Reloads every time the tab is opened, so
// likes from the feed are always there (and clears the tab's pink badge).
//
//   × on a tile    removes it at once, with "Removed … · Undo" (Undo likes it
//                  again). It still counts towards your taste.
//   ⋯ menu         currency, Save your wardrobe, Log out, and Start over
//   Log out        also at the bottom of the page; a guest is warned first
//                  (which asks first, in a dialog: it can't be undone)
//   Filter         narrows the grid by category, type, colour and pattern
//                  (src/wardrobe/filters.ts)
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { api, type Product } from "../../src/api/client";
import { friendlyError } from "../../src/api/errors";
import { useAuth } from "../../src/auth/AuthContext";
import { useLogOut } from "../../src/auth/useLogOut";
import { Button } from "../../src/ui/Button";
import { ProductTile } from "../../src/components/ProductTile";
import { WardrobeFilters } from "../../src/components/WardrobeFilters";
import { DEFAULT_CURRENCY } from "../../src/currency";
import { useDisplayCurrency } from "../../src/currencyStore";
import { clearNewLikes } from "../../src/feed/newLikes";
import { colors, space, typography } from "../../src/theme";
import { EmptyState, ErrorState } from "../../src/ui/EmptyState";
import { Menu, type MenuItem } from "../../src/ui/Menu";
import { TileSkeleton } from "../../src/ui/TileSkeleton";
import { useToast } from "../../src/ui/toast/ToastProvider";
import { useDelayedFlag } from "../../src/ui/useDelayedFlag";
import { usePageTitle } from "../../src/ui/usePageTitle";
import { CurrencyDialog, currencySymbol } from "../../src/wardrobe/CurrencyDialog";
import { NO_WARDROBE_FILTER, applyFilter, type WardrobeFilter } from "../../src/wardrobe/filters";
import { GuestNote } from "../../src/wardrobe/GuestNote";
import { restoreItem, withoutItem, type Removed } from "../../src/wardrobe/optimistic";
import { useStartOver } from "../../src/wardrobe/useStartOver";

const GAP = 12;
const PADDING = 16;
// Phone width. On a desktop the grid sits in a centred column of this width
// instead of stretching two huge tiles across the window.
const MAX_WIDTH = 430;

export default function Wardrobe() {
  usePageTitle("Wardrobe");
  const { getValidToken, user } = useAuth();
  const logOut = useLogOut();
  const router = useRouter();
  const toast = useToast();
  const startOver = useStartOver();
  const display = useDisplayCurrency();
  const { width } = useWindowDimensions();
  const columnWidth = Math.min(width, MAX_WIDTH);
  const tileWidth = Math.floor((columnWidth - PADDING * 2 - GAP) / 2);

  // null = still loading the first time; [] = loaded, nothing liked yet.
  const [items, setItems] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<WardrobeFilter>(NO_WARDROBE_FILTER);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const shown = items ? applyFilter(items, filter) : [];
  const showSkeleton = useDelayedFlag(items === null && !loadError);

  // useFocusEffect runs every time this tab comes into view.
  const load = useCallback(async () => {
    try {
      const token = await getValidToken();
      setItems((await api.wardrobe(token)).items);
      setLoadError(null);
    } catch (err) {
      const message = friendlyError(err, "Couldn't load your wardrobe.");
      // The first load failed: say so in place of the grid. A refresh failed
      // while the grid is showing: keep it, and mention it in passing.
      if (itemsRef.current === null) setLoadError(message);
      else toast.show({ kind: "error", message: `Couldn't refresh your wardrobe. ${message}` });
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      clearNewLikes(); // the Wardrobe tab's badge: seen
      void load();
    }, [load])
  );

  async function remove(product: Product) {
    const { items: rest, removed } = withoutItem(itemsRef.current ?? [], product.id);
    if (!removed) return;
    setItems(rest);
    try {
      const token = await getValidToken();
      await api.removeFromWardrobe(token, product.id);
      toast.show({
        kind: "success",
        message: `Removed ${product.name}. It still shapes your feed.`,
        action: { label: "Undo", onPress: () => void undo(removed) },
      });
    } catch (err) {
      setItems((now) => restoreItem(now ?? [], removed));
      toast.show({ kind: "error", message: `Couldn't remove that. ${friendlyError(err, "Try again.")}` });
    }
  }

  // Undo puts the piece back at once and likes it again on the server.
  async function undo(removed: Removed) {
    setItems((now) => restoreItem(now ?? [], removed));
    try {
      const token = await getValidToken();
      await api.interact(token, removed.item.id, "like");
    } catch (err) {
      setItems((now) => withoutItem(now ?? [], removed.item.id).items);
      toast.show({ kind: "error", message: `Couldn't put it back. ${friendlyError(err, "Try again.")}` });
    }
  }

  const menuItems: MenuItem[] = [
    {
      label: `Prices in ${currencySymbol(display)}${display !== DEFAULT_CURRENCY ? " (approximate)" : ""}`,
      icon: "cash-outline",
      onPress: () => setCurrencyOpen(true),
    },
    ...(user?.is_anonymous
      ? [{ label: "Save your wardrobe with an email", icon: "mail-outline" as const, onPress: () => router.push("/save") }]
      : []),
    {
      label: "Log out",
      icon: "log-out-outline",
      note: user?.email ? `Signed in as ${user.email}` : "You're browsing as a guest",
      onPress: () => void logOut(),
    },
    {
      label: "Start over…",
      icon: "refresh-outline",
      tone: "danger",
      onPress: () => void startOver().then((ok) => ok && setItems([])),
    },
  ];

  let empty = null;
  if (loadError && items === null) {
    empty = <ErrorState title="Couldn't load your wardrobe" message={loadError} onRetry={() => void load()} />;
  } else if (items === null) {
    empty = showSkeleton ? (
      <View style={s.skeletonGrid} role="progressbar" aria-busy aria-label="Loading your wardrobe">
        {Array.from({ length: 6 }, (_, i) => (
          <TileSkeleton key={i} width={tileWidth} />
        ))}
      </View>
    ) : null;
  } else if (items.length === 0) {
    empty = (
      <EmptyState
        icon="heart-outline"
        title="Your wardrobe is empty"
        message="Tap ♥ on anything you'd wear and it lands here."
        action={{ label: "Go to the feed", onPress: () => router.navigate("/feed") }}
      />
    );
  } else if (shown.length === 0) {
    empty = (
      <EmptyState
        icon="funnel-outline"
        title="Nothing matches these filters"
        message="Try fewer filters, or clear them to see everything again."
        action={{ label: "Clear filters", onPress: () => setFilter(NO_WARDROBE_FILTER) }}
      />
    );
  }

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FlatList
        style={{ width: columnWidth, alignSelf: "center" }}
        data={shown}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ gap: GAP, padding: PADDING, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={s.head}>
            <View style={s.titleRow}>
              <View style={s.title}>
                <Text style={typography.title} accessibilityRole="header">
                  Wardrobe
                </Text>
                {items && items.length > 0 && (
                  <Text style={typography.eyebrow}>
                    {items.length} {items.length === 1 ? "piece" : "pieces"}
                  </Text>
                )}
              </View>
              <Menu label="More options" items={menuItems} />
            </View>
            <GuestNote />
            {items && <WardrobeFilters items={items} shown={shown.length} filter={filter} onChange={setFilter} />}
          </View>
        }
        ListEmptyComponent={<View style={s.empty}>{empty}</View>}
        ListFooterComponent={
          <View style={s.footer}>
            <Text style={typography.meta}>{user?.email ? `Signed in as ${user.email}` : "Browsing as a guest"}</Text>
            <Button label="Log out" icon="log-out-outline" variant="secondary" size="sm" onPress={() => void logOut()} />
          </View>
        }
        renderItem={({ item }) => <ProductTile product={item} width={tileWidth} onRemove={() => void remove(item)} />}
      />
      <CurrencyDialog visible={currencyOpen} onClose={() => setCurrencyOpen(false)} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  head: { gap: space.md, marginBottom: space.xs },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { flexDirection: "row", alignItems: "baseline", gap: space.md },
  empty: { flex: 1, justifyContent: "center", paddingVertical: space.xxl },
  footer: { alignItems: "center", gap: space.sm, paddingTop: space.xl, paddingBottom: space.lg },
  skeletonGrid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
});
