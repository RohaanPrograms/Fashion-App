// The swipe feed: the wordmark and progress dots, the filter buttons, then
// one card at a time with ✕, ↷ and ♥. Every ♥ also lands in the wardrobe.
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Swipe } from "../../src/api/client";
import { FilterBar } from "../../src/components/FilterBar";
import { ProductCard } from "../../src/components/ProductCard";
import { WhyPanel } from "../../src/components/WhyPanel";
import { FeedHeader } from "../../src/feed/FeedHeader";
import { exhaustedMessage } from "../../src/feed/filters";
import { useFeed } from "../../src/feed/useFeed";
import { colors, space, styles } from "../../src/theme";

export default function Feed() {
  const feed = useFeed();
  const { card } = feed;
  const [whyOpen, setWhyOpen] = useState(false);

  function swipe(type: Swipe) {
    setWhyOpen(false); // the next card starts with the panel closed
    void feed.swipe(type);
  }

  let body;
  if (card) {
    body = (
      <ProductCard
        key={card.product.id}
        product={card.product}
        onLike={() => swipe("like")}
        onDislike={() => swipe("dislike")}
        onSkip={() => swipe("skip")}
        onToggleWhy={() => setWhyOpen((open) => !open)}
        whyOpen={whyOpen}
      >
        <WhyPanel product={card.product} reason={card.reason} likesNeeded={feed.progress?.likesNeeded ?? 0} />
      </ProductCard>
    );
  } else if (feed.exhausted) {
    body = <Text style={[styles.subtitle, s.center]}>{exhaustedMessage(feed.filter, feed.options)}</Text>;
  } else if (feed.error) {
    body = (
      <Pressable style={[styles.button, s.retry]} onPress={feed.retry}>
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    );
  } else {
    body = <ActivityIndicator size="large" color={colors.ink} />;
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
      {feed.error && <Text style={[styles.error, s.center]}>{feed.error}</Text>}
      <View style={s.body}>{body}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: space.lg, paddingBottom: space.lg },
  body: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: space.md },
  center: { textAlign: "center" },
  retry: { paddingHorizontal: space.xl },
});
