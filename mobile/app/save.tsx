// "Save your wardrobe": turns this guest into a normal account WITHOUT
// changing its id, so every like and set is kept. It's also how anyone makes
// an account ("Sign up" on the login screen starts a guest and comes here).
//   1. email           -> the server asks Supabase to email a one-time code
//   2. code + password -> the code confirms the address (the account stops
//                         being a guest), then the password is set at once
// Code and password are on the SAME screen so nobody can leave between them
// and end up with a confirmed account that has no password. If the password
// is refused (say, too weak), only the password box stays: the email is
// already confirmed by then. Obvious slips are pointed out under each box
// before anything is sent.
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { friendlyError } from "../src/api/errors";
import { useAuth } from "../src/auth/AuthContext";
import { MIN_PASSWORD, codeProblem, emailProblem, passwordProblem } from "../src/auth/validate";
import { colors, space, styles, typography } from "../src/theme";
import { Button } from "../src/ui/Button";
import { TextField } from "../src/ui/TextField";
import { usePageTitle } from "../src/ui/usePageTitle";
import { Wordmark } from "../src/ui/Wordmark";

// "password" is only reached if the code worked but the password was refused.
type Stage = "email" | "confirm" | "password";

const COPY: Record<Stage, { title: string; button: string }> = {
  email: { title: "Save your wardrobe", button: "Send code" },
  confirm: { title: "Check your email", button: "Save" },
  password: { title: "Choose another password", button: "Save" },
};

export default function Save() {
  usePageTitle("Save your wardrobe");
  const { startUpgrade, confirmUpgrade, setPassword } = useAuth();
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPasswordText] = useState("");
  const [touched, setTouched] = useState({ email: false, code: false, password: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailError = touched.email ? emailProblem(email) : null;
  const codeError = touched.code ? codeProblem(code) : null;
  const passwordError = touched.password ? passwordProblem(password) : null;

  async function run(step: () => Promise<void>, fallback: string) {
    setError(null);
    setBusy(true);
    try {
      await step();
    } catch (e) {
      setError(friendlyError(e, fallback));
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (stage === "email") {
      setTouched((t) => ({ ...t, email: true }));
      if (emailProblem(email) !== null) return;
      void run(async () => {
        await startUpgrade(email.trim());
        setStage("confirm");
      }, "Couldn't send the code. Check the email address and try again.");
    } else if (stage === "confirm") {
      setTouched((t) => ({ ...t, code: true, password: true }));
      if (codeProblem(code) !== null || passwordProblem(password) !== null) return;
      void run(async () => {
        await confirmUpgrade(email.trim(), code);
        // The account is confirmed now. If the password is refused below,
        // the screen stays on just the password box.
        setStage("password");
        await setPassword(password);
        router.replace("/");
      }, "That code didn't work. Check it, or send a new one.");
    } else {
      setTouched((t) => ({ ...t, password: true }));
      if (passwordProblem(password) !== null) return;
      void run(async () => {
        await setPassword(password);
        router.replace("/");
      }, "That password was refused. Try a longer or less common one.");
    }
  }

  const hint =
    stage === "email"
      ? "We'll email you a code. Nothing you've swiped is lost."
      : stage === "confirm"
        ? `Type the code we sent to ${email.trim()}, and choose a password so you can log in anywhere.`
        : "Your email is confirmed, but that password was refused. Try a longer or less common one.";

  const passwordField = (
    <TextField
      label="Password"
      value={password}
      onChangeText={setPasswordText}
      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
      error={passwordError}
      hint={password.length >= MIN_PASSWORD ? "Long enough ✓" : `At least ${MIN_PASSWORD} characters`}
      secure
      placeholder={`At least ${MIN_PASSWORD} characters`}
      autoComplete="new-password"
      onSubmitEditing={submit}
    />
  );

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <View style={s.column}>
          <Wordmark />
          <View style={s.heading}>
            <Text style={typography.title} accessibilityRole="header">
              {COPY[stage].title}
            </Text>
            <Text style={s.hint}>{hint}</Text>
          </View>

          {stage === "email" && (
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
              onSubmitEditing={submit}
            />
          )}
          {stage === "confirm" && (
            <>
              <TextField
                label="Code"
                value={code}
                onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
                onBlur={() => setTouched((t) => ({ ...t, code: true }))}
                error={codeError}
                placeholder="12345678"
                keyboardType="number-pad"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
              />
              {passwordField}
            </>
          )}
          {stage === "password" && passwordField}

          {error && (
            <Text style={s.formError} role="alert">
              {error}
            </Text>
          )}
          <Button label={COPY[stage].button} onPress={submit} loading={busy} />

          {stage === "email" && (
            // For a guest who already has an account (say, from another device).
            // The login screen warns that this guest's likes stay behind.
            <View style={styles.linkRow}>
              <Text style={styles.linkText}>Already have an account? </Text>
              <Link href="/login" style={styles.link}>
                Log in
              </Link>
            </View>
          )}

          {stage === "confirm" && (
            <Pressable
              style={styles.linkRow}
              accessibilityRole="button"
              onPress={() => {
                setCode("");
                setTouched((t) => ({ ...t, code: false }));
                setStage("email");
              }}
            >
              <Text style={styles.link}>Use a different email, or send a new code</Text>
            </Pressable>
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
  heading: { gap: space.sm, marginTop: space.sm },
  hint: { ...typography.body, color: colors.inkSoft },
  formError: { color: colors.danger, fontSize: 14 },
});
