// People open links on laptops, and a full-width swipe app on a big monitor
// looks broken (a tab bar stretched across the screen, buttons far apart).
// On a wide browser window this shows the whole app at phone width, centred
// on the brand's backdrop; from 900 px wide, the FitFeed wordmark, its
// one-line pitch, links to how it works and to the code, and the keyboard
// shortcuts sit beside it. On phones, and narrow windows, it does nothing.
import { Link } from "expo-router";
import type { ReactNode } from "react";
import { Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { colors, fonts, space, typography } from "../theme";
import { Wordmark } from "../ui/Wordmark";

const PHONE_WIDTH = 430;
const BRAND_FROM = 900; // wide enough for the brand column beside the phone
const PROJECT_PAGE = "https://rohaanprograms.github.io/Fashion-App/";
const CODE = "https://github.com/RohaanPrograms/Fashion-App";

export function PhoneFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== "web" || width <= PHONE_WIDTH) return <>{children}</>;
  return (
    <View style={s.backdrop}>
      {width >= BRAND_FROM && (
        <View style={s.brand}>
          <Wordmark size={44} />
          <Text style={s.pitch}>
            A fashion feed that <Text style={s.accent}>learns</Text> your taste in three swipes.
          </Text>
          <Text style={typography.eyebrow}>A machine-learning project</Text>
          <View style={s.links}>
            <Link href={PROJECT_PAGE} target="_blank" style={s.link}>
              How it works ↗
            </Link>
            <Link href={CODE} target="_blank" style={s.link}>
              Read the code ↗
            </Link>
          </View>
          <Text style={[typography.eyebrow, s.keys]}>← → to swipe · ↓ not sure · I for details</Text>
        </View>
      )}
      <View style={s.phone}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, flexDirection: "row", justifyContent: "center", gap: 72, backgroundColor: colors.panel },
  brand: { width: 340, justifyContent: "center", gap: space.lg },
  // 24 px, so the pink word counts as large text (3:1 needed, 3.9:1 here).
  pitch: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, color: colors.ink },
  accent: { fontStyle: "italic", color: colors.accent },
  links: { flexDirection: "row", gap: space.xl },
  link: { fontSize: 15, fontWeight: "600", color: colors.ink, textDecorationLine: "underline" },
  keys: { marginTop: space.md },
  phone: {
    flex: 1,
    maxWidth: PHONE_WIDTH,
    width: PHONE_WIDTH,
    backgroundColor: colors.paper,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
});
