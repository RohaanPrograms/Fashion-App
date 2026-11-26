// The three buttons under the feed card: ✕ (dislike), ↷ ("Not sure") and ♥
// (like). Big targets for the two real decisions, a smaller one for the
// in-between. Disabled while cards are loading, so a tap can't go nowhere.
import { StyleSheet, View } from "react-native";

import { sizes, space } from "../theme";
import { IconButton } from "../ui/IconButton";

type Props = {
  onDislike: () => void;
  onSkip: () => void;
  onLike: () => void;
  disabled?: boolean;
};

export function ActionBar({ onDislike, onSkip, onLike, disabled = false }: Props) {
  return (
    <View style={s.bar}>
      <IconButton icon="close" label="Dislike" size={sizes.action} onPress={onDislike} disabled={disabled} />
      <IconButton
        icon="arrow-redo-outline"
        label="Not sure: show me this again later"
        tooltip="Not sure"
        size={sizes.actionSmall}
        tone="soft"
        onPress={onSkip}
        disabled={disabled}
      />
      <IconButton icon="heart-outline" label="Like" size={sizes.action} tone="accent" onPress={onLike} disabled={disabled} />
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, paddingTop: space.md, paddingBottom: space.xs },
});
