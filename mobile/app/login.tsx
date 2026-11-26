// Log in: email + password. A visitor is never sent here on a first visit
// (they start as a guest); it's reached after logging out, from "Couldn't
// start", or when a session has ended. Obvious slips (an email without an @)
// are pointed out under the box before anything is sent.
import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { friendlyError } from "../src/api/errors";
import { useAuth } from "../src/auth/AuthContext";
import { emailProblem } from "../src/auth/validate";
import { colors, space, styles, typography } from "../src/theme";
import { Button } from "../src/ui/Button";
import { Notice } from "../src/ui/Notice";
import { TextField } from "../src/ui/TextField";
import { usePageTitle } from "../src/ui/usePageTitle";
import { Wordmark } from "../src/ui/Wordmark";

export default function Login() {
  usePageTitle("Log in");
  const { signIn, user, continueAsGuest, sessionEnded } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailError = touched.email ? emailProblem(email) : null;
  const passwordError = touched.password && password.length === 0 ? "Enter your password." : null;

  async function onSubmit() {
    setTouched({ email: true, password: true });
    if (emailProblem(email) !== null || password.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/"); // the first screen sends a signed-in user into the app
    } catch (e) {
      setError(friendlyError(e, "Something went wrong. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <View style={s.column}>
          <Wordmark />
          <Text style={[typography.title, s.title]} accessibilityRole="header">
            Log in
          </Text>
          {sessionEnded ? (
            <Notice>
              Your session ended. Log in again, or continue as a new guest. A guest's likes can't be brought back
              once its session ends.
            </Notice>
          ) : user?.is_anonymous ? (
            <Notice>
              Logging in switches to that account. This guest's likes stay with the guest; to keep them, save your
              wardrobe with an email instead.
            </Notice>
          ) : null}

          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            error={emailError}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            inputMode="email"
            autoComplete="email"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={passwordError}
            secure
            placeholder="Your password"
            autoComplete="current-password"
            onSubmitEditing={() => void onSubmit()}
          />

          {error && (
            <Text style={s.formError} role="alert">
              {error}
            </Text>
          )}
          <Button label="Log in" onPress={() => void onSubmit()} loading={submitting} />

          {(!user || user.is_anonymous) && (
            // There is one way to make an account: start as a guest (if not one
            // already) and "save your wardrobe" with an emailed code + password.
            // Anything liked before saving is kept.
            <View style={styles.linkRow}>
              <Text style={styles.linkText}>Don't have an account? </Text>
              <Pressable
                accessibilityRole="link"
                onPress={async () => {
                  if (!user) await continueAsGuest();
                  router.push("/save");
                }}
              >
                <Text style={styles.link}>Sign up</Text>
              </Pressable>
            </View>
          )}

          {!user && (
            <Button
              label="Continue as a guest"
              variant="ghost"
              onPress={async () => {
                await continueAsGuest();
                router.replace("/");
              }}
            />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.paper },
  screen: { flexGrow: 1, justifyContent: "center", padding: space.xl },
  column: { width: "100%", maxWidth: 400, alignSelf: "center", gap: space.lg },
  title: { marginTop: space.sm },
  formError: { color: colors.danger, fontSize: 14 },
});
