// "FitFeed." in the landing page's serif, with its pink full stop. Screen
// readers hear "FitFeed", not "FitFeed dot".
import { Text } from "react-native";

import { colors, typography } from "../theme";

export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <Text style={[typography.wordmark, { fontSize: size }]} accessibilityRole="header" aria-label="FitFeed">
      FitFeed<Text style={{ color: colors.accent }}>.</Text>
    </Text>
  );
}
