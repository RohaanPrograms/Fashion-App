// The front screen: where Log out lands. The wordmark and pitch, a big
// "Continue as a guest" (straight into the feed, no sign-up), and Log in /
// Sign up underneath for people with an account or who want one.
// (A first visit never sees this: it opens straight into the feed as a guest.)
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { friendlyError } from "../src/api/errors";
import { useAuth } from "../src/auth/AuthContext";
import { colors, fonts, space, typography } from "../src/theme";
import { Button } from "../src/ui/Button";
import { usePageTitle } from "../src/ui/usePageTitle";
import { Wordmark } from "../src/ui/Wordmark";

export default function Welcome() {
  usePageTitle("Welcome");
  const { continueAsGuest, startupError } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<"guest" | "signup" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Starting a guest can fail (offline, or too many new guests from this network).
  async function startGuest(then: "/" | "/save", which: "guest" | "signup") {
    setBusy(which);
    setError(null);
    try {
      await continueAsGuest();
      router.replace(then);
    } catch (e) {
      setError(friendlyError(e, "Couldn't start a guest. Try again."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={s.screen}>
      <View style={s.column}>
        <Wordmark size={44} />
        <Text style={s.pitch}>
          A fashion feed that <Text style={s.accent}>learns</Text> your taste in three swipes.
        </Text>
        <Text style={typography.body}>Swipe through real garments, keep what you like, and build outfits from it.</Text>

        {(error || startupError) && (
          <Text style={s.error} role="alert">
            {error ?? startupError}
          </Text>
        )}

        <View style={s.actions}>
          <Button
            label="Continue as a guest"
            icon="arrow-forward"
            onPress={() => void startGuest("/", "guest")}
            loading={busy === "guest"}
          />
          <Button label="Log in" variant="secondary" onPress={() => router.push("/login")} />
          <Button
            label="Sign up with an email"
            variant="ghost"
            onPress={() => void startGuest("/save", "signup")}
            loading={busy === "signup"}
          />
        </View>
        <Text style={typography.meta}>No account needed: guests keep their likes on this device.</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, justifyContent: "center", padding: space.xl },
  column: { width: "100%", maxWidth: 400, alignSelf: "center", gap: space.lg },
  // 26 px, so the pink word counts as large text for contrast.
  pitch: { fontFamily: fonts.display, fontSize: 26, lineHeight: 33, color: colors.ink },
  accent: { fontStyle: "italic", color: colors.accent },
  actions: { gap: space.sm, marginTop: space.md },
  error: { color: colors.danger, fontSize: 14 },
});
