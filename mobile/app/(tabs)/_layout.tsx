// The bottom tab bar: the whole app is these three tabs.
//   Feed      swipe cards; every like lands in the wardrobe
//   Wardrobe  everything you liked
//   Sets      outfits built from the wardrobe
//
// The folder name in brackets, (tabs), is a "group": it organises files
// without adding to the web address, so app/(tabs)/feed.tsx is just /feed.
// The open tab shows a filled icon, the others an outline.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/auth/AuthContext";
import { badgeText, useNewLikes } from "../../src/feed/newLikes";
import { colors, typography } from "../../src/theme";
import { BootScreen } from "../../src/ui/BootScreen";
import type { IconName } from "../../src/ui/IconButton";

// The bar's own height, room for a 24 px icon and a 12 px label. The default
// (48 px) squeezed the label box to 10 px and cut the words off. Phones with a
// home-indicator strip get that strip's height on top (the bar pads itself).
const TAB_BAR_HEIGHT = 58;

function tabIcon(on: IconName, off: IconName) {
  return ({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) => (
    <Ionicons name={focused ? on : off} size={size} color={color} />
  );
}

export default function TabLayout() {
  const { loading } = useAuth();
  const insets = useSafeAreaInsets();
  const newLikes = useNewLikes(); // likes since the Wardrobe was last opened: its pink badge

  // On a reload the tabs open before the saved session has been checked (the
  // root gate lets them, so the address isn't lost). Wait here until we know
  // who the visitor is, so no tab asks the server for data too early.
  if (loading) return <BootScreen />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.line,
          height: TAB_BAR_HEIGHT + insets.bottom,
        },
        tabBarLabelStyle: { ...typography.tab, lineHeight: 16 },
      }}
    >
      <Tabs.Screen name="feed" options={{ title: "Feed", tabBarIcon: tabIcon("albums", "albums-outline") }} />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: "Wardrobe",
          tabBarIcon: tabIcon("shirt", "shirt-outline"),
          tabBarBadge: badgeText(newLikes),
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.accentInk, fontSize: 11, fontWeight: "700" },
        }}
      />
      {/* The file matches the server's /v1/outfits; visitors see "Sets". */}
      <Tabs.Screen name="outfits" options={{ title: "Sets", tabBarIcon: tabIcon("layers", "layers-outline") }} />
    </Tabs>
  );
}
