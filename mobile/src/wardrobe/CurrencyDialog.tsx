// "Show prices in…": the list of offered currencies in a dialog, opened from
// the Wardrobe's ⋯ menu. Picking one updates every price in the app at once
// and is remembered on this device (src/currencyStore.ts).
import { StyleSheet, Text, View } from "react-native";

import { CURRENCIES } from "../currency";
import { setDisplayCurrency, useDisplayCurrency } from "../currencyStore";
import { colors, space } from "../theme";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Dialog } from "../ui/dialog/Dialog";

export function CurrencyDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const display = useDisplayCurrency();
  return (
    <Dialog
      visible={visible}
      onRequestClose={onClose}
      title="Show prices in"
      footer={<Button label="Done" variant="secondary" size="sm" onPress={onClose} />}
    >
      <Text style={s.note}>Prices are converted from pounds at a fixed rate, so other currencies are approximate.</Text>
      <View style={s.chips}>
        {CURRENCIES.map(({ code, label }) => (
          <Chip
            key={code}
            label={label}
            selected={code === display}
            small
            onPress={() => {
              setDisplayCurrency(code);
              onClose();
            }}
          />
        ))}
      </View>
    </Dialog>
  );
}

/** "CA$" for CAD: the first word of its label. */
export function currencySymbol(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.label.split(" ")[0] ?? code;
}

const s = StyleSheet.create({
  note: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
