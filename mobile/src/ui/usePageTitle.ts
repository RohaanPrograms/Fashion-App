// The browser tab's title for the screen that's open: "Wardrobe · FitFeed".
// It follows focus rather than mounting, because the tab screens all stay
// mounted in the background. Nothing happens on phones (no tab to name).
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Platform } from "react-native";

export function usePageTitle(title: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "web" || typeof document === "undefined") return;
      document.title = title === "FitFeed" ? title : `${title} · FitFeed`;
    }, [title])
  );
}
