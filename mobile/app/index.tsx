// The first screen. While AuthContext finds or creates a session it shows the
// start-up screen; then it sends the visitor on:
//   signed in (guest or not)  -> the app
//   couldn't start a session  -> the reason, with "Try again" and "Log in"
//   signed out on purpose     -> the welcome screen (guest, log in or sign up)
import { Redirect, useRouter } from "expo-router";
import { View } from "react-native";

import { useAuth } from "../src/auth/AuthContext";
import { styles } from "../src/theme";
import { BootScreen } from "../src/ui/BootScreen";
import { ErrorState } from "../src/ui/EmptyState";
import { usePageTitle } from "../src/ui/usePageTitle";

export default function Index() {
  usePageTitle("FitFeed");
  const { user, loading, startupError, restoreOrStartGuest } = useAuth();
  const router = useRouter();

  if (loading) return <BootScreen />;
  if (user) return <Redirect href="/feed" />;
  if (startupError) {
    return (
      <View style={styles.centered}>
        <ErrorState
          title="Couldn't start"
          message={startupError}
          onRetry={() => void restoreOrStartGuest()}
          secondary={{ label: "Log in", onPress: () => router.push("/login") }}
        />
      </View>
    );
  }
  return <Redirect href="/welcome" />;
}
