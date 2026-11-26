// Your saved sets, each as an outfit board: the pieces head to toe, the name,
// the total. "New set" opens the builder; Edit opens the same builder
// pre-filled (src/outfits/BuilderScreen.tsx). Delete asks first, in a dialog.
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { api, type Outfit } from "../../src/api/client";
import { friendlyError } from "../../src/api/errors";
import { useAuth } from "../../src/auth/AuthContext";
import { SetCard, SetCardSkeleton } from "../../src/outfits/SetCard";
import { colors, space, typography } from "../../src/theme";
import { Button } from "../../src/ui/Button";
import { useConfirm } from "../../src/ui/dialog/ConfirmProvider";
import { EmptyState, ErrorState } from "../../src/ui/EmptyState";
import { useToast } from "../../src/ui/toast/ToastProvider";
import { useDelayedFlag } from "../../src/ui/useDelayedFlag";
import { usePageTitle } from "../../src/ui/usePageTitle";

const MAX_WIDTH = 430; // phone width; a centred column on desktop

export default function Outfits() {
  usePageTitle("Sets");
  const { getValidToken } = useAuth();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const outfitsRef = useRef(outfits);
  outfitsRef.current = outfits;
  const showSkeleton = useDelayedFlag(outfits === null && !loadError);

  // Reload whenever the tab is opened, including on return from the builder.
  const load = useCallback(async () => {
    try {
      const token = await getValidToken();
      setOutfits((await api.outfits(token)).outfits);
      setLoadError(null);
    } catch (err) {
      const message = friendlyError(err, "Couldn't load your sets.");
      if (outfitsRef.current === null) setLoadError(message);
      else toast.show({ kind: "error", message: `Couldn't refresh your sets. ${message}` });
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function remove(outfit: Outfit) {
    const ok = await confirm({
      title: `Delete "${outfit.name}"?`,
      message: "The set goes; its pieces stay in your wardrobe.",
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    const before = outfitsRef.current ?? [];
    setOutfits(before.filter((o) => o.id !== outfit.id));
    try {
      const token = await getValidToken();
      await api.deleteOutfit(token, outfit.id);
      toast.show({ kind: "success", message: `Deleted ${outfit.name}.` });
    } catch (err) {
      setOutfits(before);
      toast.show({ kind: "error", message: `Couldn't delete that set. ${friendlyError(err, "Try again.")}` });
    }
  }

  let empty = null;
  if (loadError && outfits === null) {
    empty = <ErrorState title="Couldn't load your sets" message={loadError} onRetry={() => void load()} />;
  } else if (outfits === null) {
    empty = showSkeleton ? (
      <View style={s.skeletons} role="progressbar" aria-busy aria-label="Loading your sets">
        <SetCardSkeleton />
        <SetCardSkeleton />
      </View>
    ) : null;
  } else if (outfits.length === 0) {
    empty = (
      <EmptyState
        icon="layers-outline"
        title="No sets yet"
        message="Put pieces from your wardrobe together into an outfit: at least two."
        action={{ label: "Build a set", onPress: () => router.push("/outfits/new") }}
      />
    );
  }

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FlatList
        style={{ width: Math.min(width, MAX_WIDTH), alignSelf: "center" }}
        data={outfits ?? []}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: space.lg, gap: space.lg, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={s.header}>
            <Text style={typography.title} accessibilityRole="header">
              Sets
            </Text>
            <Button label="New set" icon="add" size="sm" onPress={() => router.push("/outfits/new")} />
          </View>
        }
        ListEmptyComponent={<View style={s.empty}>{empty}</View>}
        renderItem={({ item }) => (
          <SetCard
            outfit={item}
            onEdit={() => router.push({ pathname: "/outfits/[id]/edit", params: { id: item.id } })}
            onDelete={() => void remove(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  empty: { flex: 1, justifyContent: "center", paddingVertical: space.xxl },
  skeletons: { gap: space.lg },
});
