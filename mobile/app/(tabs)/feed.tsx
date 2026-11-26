// The swipe feed: the wordmark and progress dots, the filter buttons, the
// card stack, and ✕ ↷ ♥ underneath. Every ♥ also lands in the wardrobe.
//
// Three ways to decide, all ending in the same fly-off animation: drag the
// card, press a button, or (on a computer) press ← ↓ →.
//
// The middle of the screen (the "stage") is measured once, and the cards,
// their loading skeleton, and the empty or error states all fill that same
// space, so switching between them never moves anything else.
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Platform, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Swipe } from "../../src/api/client";
import { FilterBar } from "../../src/components/FilterBar";
import { ProductCard } from "../../src/components/ProductCard";
import { WhyPanel } from "../../src/components/WhyPanel";
import { ActionBar } from "../../src/feed/ActionBar";
import { CardSkeleton } from "../../src/feed/CardSkeleton";
import { FeedHeader } from "../../src/feed/FeedHeader";
import { NO_PICKS, exhaustedCopy } from "../../src/feed/filters";
import { keyAction } from "../../src/feed/keyboard";
import { SwipeDeck, SwipeStamps, type SwipeDeckHandle } from "../../src/feed/SwipeDeck";
import { useFeed } from "../../src/feed/useFeed";
import { colors, space } from "../../src/theme";
import { EmptyState, ErrorState } from "../../src/ui/EmptyState";
import { isOverlayOpen } from "../../src/ui/overlays";
import { useToast, useToastOffset } from "../../src/ui/toast/ToastProvider";
import { useDelayedFlag } from "../../src/ui/useDelayedFlag";
import { usePageTitle } from "../../src/ui/usePageTitle";
import { useStartOver } from "../../src/wardrobe/useStartOver";

// The ✕ ↷ ♥ bar's height (64 px buttons, 12 px above, 4 below) plus the
// screen's bottom padding: toasts sit above it, never over the buttons.
const ACTION_BAR_HEIGHT = 88;

export default function Feed() {
  usePageTitle("Feed");
  const toast = useToast();
  useToastOffset(ACTION_BAR_HEIGHT);
  const startOver = useStartOver();
  const feed = useFeed({
    onSwipeError: (message, retry) =>
      toast.show({ kind: "error", message: `That swipe didn't save. ${message}`, action: { label: "Retry", onPress: retry } }),
    onPersonalised: () =>
      toast.show({ kind: "success", message: "Your feed is personalised now. Every card is picked for your taste." }),
  });
  const { card } = feed;
  const deck = useRef<SwipeDeckHandle>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [likePulse, setLikePulse] = useState(0);
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const loading = !card && !feed.exhausted && !feed.loadError;
  const showSkeleton = useDelayedFlag(loading);

  function measure(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setStage((s) => (s.width === width && s.height === height ? s : { width, height }));
  }

  // Buttons and keys: fly the top card off; the deck reports back below.
  const act = useCallback((type: Swipe) => deck.current?.swipe(type), []);

  // Keyboard shortcuts while the Feed tab is open (computers only).
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "web" || typeof window === "undefined") return;
      function onKey(e: KeyboardEvent) {
        const el = document.activeElement as HTMLElement | null;
        const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
        const action = keyAction(
          e.key,
          { alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey },
          { typing, overlayOpen: isOverlayOpen() }
        );
        if (!action) return;
        e.preventDefault();
        if (action === "details") setWhyOpen((open) => !open);
        else act(action);
      }
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [act])
  );

  let body = null;
  if (card) {
    body = (
      <SwipeDeck
        ref={deck}
        top={card}
        next={feed.nextCard}
        space={stage}
        onDecide={(type) => {
          setWhyOpen(false); // the next card starts with the panel closed
          if (type === "like") setLikePulse((n) => n + 1);
        }}
        onSwipe={(type) => void feed.swipe(type)}
        renderCard={(item, isTop, stamps, reveal) => (
          <ProductCard
            product={item.product}
            space={stage}
            onToggleWhy={isTop ? () => setWhyOpen((open) => !open) : undefined}
            whyOpen={isTop && whyOpen}
            overlay={stamps ? <SwipeStamps stamps={stamps} /> : null}
            textOpacity={reveal}
          >
            {isTop && (
              <WhyPanel product={item.product} reason={item.reason} likesNeeded={feed.progress?.likesNeeded ?? 0} />
            )}
          </ProductCard>
        )}
      />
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
          likePulse={likePulse}
          onDislike={() => act("dislike")}
          onSkip={() => act("skip")}
          onLike={() => act("like")}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: space.lg, paddingBottom: space.sm },
  stage: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: space.md },
});
