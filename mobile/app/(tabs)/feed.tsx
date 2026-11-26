// The swipe feed: the wordmark and progress dots, the filter buttons, then
// one card at a time, and ✕ ↷ ♥ underneath. Every ♥ also lands in the wardrobe.
//
// The middle of the screen (the "stage") is measured once, and the card, its
// loading skeleton, and the empty or error states all fill that same space,
// so switching between them never moves anything else.
import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Swipe } from "../../src/api/client";
import { FilterBar } from "../../src/components/FilterBar";
import { ProductCard } from "../../src/components/ProductCard";
import { WhyPanel } from "../../src/components/WhyPanel";
import { ActionBar } from "../../src/feed/ActionBar";
import { CardSkeleton } from "../../src/feed/CardSkeleton";
import { FeedHeader } from "../../src/feed/FeedHeader";
import { NO_PICKS, exhaustedCopy } from "../../src/feed/filters";
import { useFeed } from "../../src/feed/useFeed";
import { colors, space } from "../../src/theme";
import { EmptyState, ErrorState } from "../../src/ui/EmptyState";
import { useToast, useToastOffset } from "../../src/ui/toast/ToastProvider";
import { useDelayedFlag } from "../../src/ui/useDelayedFlag";
import { useStartOver } from "../../src/wardrobe/useStartOver";

// The ✕ ↷ ♥ bar's height (64 px buttons, 12 px above, 4 below) plus the
// screen's bottom padding: toasts sit above it, never over the buttons.
const ACTION_BAR_HEIGHT = 88;

export default function Feed() {
  const toast = useToast();
  useToastOffset(ACTION_BAR_HEIGHT);
  const startOver = useStartOver();
  const feed = useFeed({
    onSwipeError: (message, retry) =>
      toast.show({ kind: "error", message: `That swipe didn't save. ${message}`, action: { label: "Retry", onPress: retry } }),
  });
  const { card } = feed;
  const [whyOpen, setWhyOpen] = useState(false);
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const loading = !card && !feed.exhausted && !feed.loadError;
  const showSkeleton = useDelayedFlag(loading);

  function measure(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setStage((s) => (s.width === width && s.height === height ? s : { width, height }));
  }

  function swipe(type: Swipe) {
    setWhyOpen(false); // the next card starts with the panel closed
    void feed.swipe(type);
  }

  let body = null;
  if (card) {
    body = (
      <ProductCard
        key={card.product.id}
        product={card.product}
        space={stage}
        onToggleWhy={() => setWhyOpen((open) => !open)}
        whyOpen={whyOpen}
      >
        <WhyPanel product={card.product} reason={card.reason} likesNeeded={feed.progress?.likesNeeded ?? 0} />
      </ProductCard>
    );
  } else if (feed.exhausted) {
    const copy = exhaustedCopy(feed.filter, feed.options);
    body = (
      <EmptyState
        icon="checkmark-done-outline"
        title={copy.title}
        message={copy.message}
        action={
          copy.action === "show-everything"
            ? { label: "Show everything", onPress: () => feed.setFilter(NO_PICKS) }
            : { label: "Start over", onPress: () => void startOver() }
        }
      />
    );
  } else if (feed.loadError) {
    body = <ErrorState title="Couldn't load your feed" message={feed.loadError} onRetry={feed.retry} />;
  } else if (showSkeleton) {
    body = <CardSkeleton space={stage} />;
  }

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FeedHeader progress={feed.progress} />
      <FilterBar
        options={feed.options}
        picks={feed.filter}
        onChange={(picks) => {
          setWhyOpen(false); // new cards are coming; start them closed
          feed.setFilter(picks);
        }}
      />
      <View style={s.stage} onLayout={measure}>
        {body}
      </View>
      {(card || loading) && (
        <ActionBar
          disabled={!card}
          onDislike={() => swipe("dislike")}
          onSkip={() => swipe("skip")}
          onLike={() => swipe("like")}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: space.lg, paddingBottom: space.sm },
  stage: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: space.md },
});
