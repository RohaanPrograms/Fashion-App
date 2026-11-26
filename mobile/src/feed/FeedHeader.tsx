// The top of the feed: the wordmark, and three dots that fill as you like
// things. From the third like on, the dots turn pink and the label says
// "For you". Screen readers hear the full sentence ("Best-sellers for now ·
// like 2 more to personalise"), and hear it again whenever it changes.
import { StyleSheet, Text, View } from "react-native";

import { colors, space, srOnly, typography } from "../theme";
import { Wordmark } from "../ui/Wordmark";
import { progressBadge, type Progress } from "./progress";

export function FeedHeader({ progress }: { progress: Progress | null }) {
  const badge = progressBadge(progress);
  return (
    <View style={s.row}>
      <Wordmark />
      {badge && (
        <View style={s.progress} accessibilityLiveRegion="polite">
          <View style={s.dots} aria-hidden>
            {Array.from({ length: badge.total }, (_, i) => (
              <View key={i} style={[s.dot, i < badge.filled && (badge.personalised ? s.dotPink : s.dotInk)]} />
            ))}
          </View>
          <Text style={[typography.eyebrow, badge.personalised && s.labelOn]} aria-hidden>
            {badge.label}
          </Text>
          <Text style={srOnly}>{badge.description}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: space.sm, paddingBottom: space.xs },
  progress: { flexDirection: "row", alignItems: "center", gap: space.sm },
  dots: { flexDirection: "row", gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.inkSoft },
  dotInk: { backgroundColor: colors.ink, borderColor: colors.ink },
  dotPink: { backgroundColor: colors.accent, borderColor: colors.accent },
  labelOn: { color: colors.ink },
});
