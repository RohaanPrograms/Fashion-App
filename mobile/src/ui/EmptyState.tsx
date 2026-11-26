// What a screen shows when there's nothing to show, or something failed: an
// icon in a soft circle, a short title, one line saying what to do, and a
// button that does it. Every empty or failed screen uses this, so they all
// look and behave alike.
import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View } from "react-native";

import { colors, space, typography } from "../theme";
import { Button } from "./Button";
import type { IconName } from "./IconButton";

type Action = { label: string; onPress: () => void };

type Props = {
  icon: IconName;
  title: string;
  message: string;
  action?: Action;
  secondary?: Action;
  tone?: "default" | "error";
};

export function EmptyState({ icon, title, message, action, secondary, tone = "default" }: Props) {
  const error = tone === "error";
  return (
    <View style={s.wrap} role={error ? "alert" : undefined}>
      <View style={[s.circle, error && s.circleError]}>
        <Ionicons name={icon} size={28} color={error ? colors.danger : colors.ink} />
      </View>
      <Text style={[typography.heading, s.center]}>{title}</Text>
      <Text style={[typography.body, s.message]}>{message}</Text>
      {(action || secondary) && (
        <View style={s.actions}>
          {action && <Button label={action.label} onPress={action.onPress} />}
          {secondary && <Button label={secondary.label} variant="ghost" onPress={secondary.onPress} />}
        </View>
      )}
    </View>
  );
}

/** A load that failed: the friendly reason and "Try again". */
export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  secondary,
}: {
  title?: string;
  message: string;
  onRetry: () => void;
  secondary?: Action;
}) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      tone="error"
      title={title}
      message={message}
      action={{ label: "Try again", onPress: onRetry }}
      secondary={secondary}
    />
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", alignSelf: "center", maxWidth: 340, paddingHorizontal: space.xl, gap: space.md },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.panel,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.xs,
  },
  circleError: { backgroundColor: "rgba(179, 38, 30, 0.1)" },
  center: { textAlign: "center" },
  message: { color: colors.inkSoft, textAlign: "center" },
  actions: { alignItems: "center", gap: space.xs, marginTop: space.sm },
});
