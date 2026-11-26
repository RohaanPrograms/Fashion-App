// A "⋯" button that opens a short list of actions (a dropdown menu), like the
// Wardrobe's currency, account and Start over. Accessible: the button says it
// opens a menu and whether it's open; while open, keyboard focus stays in the
// menu, Escape or a tap outside closes it, and focus returns to the ⋯ button
// (React Native's Modal does that focus handling in a browser). The Modal
// itself never animates (see useEntrance.ts for why); the list fades in.
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef, useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { colors, radius, shadow, space } from "../theme";
import { IconButton, type IconName } from "./IconButton";
import { useEntrance } from "./useEntrance";
import { useOverlay } from "./overlays";

export type MenuItem = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  tone?: "danger";
  note?: string; // a second, quieter line ("Signed in as …")
};

export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ top: 0, right: 0 });
  const trigger = useRef<View>(null);
  const { width } = useWindowDimensions();
  useOverlay(open);

  // Open just under the ⋯ button, lined up with its right edge.
  function show() {
    const node = trigger.current;
    if (!node) return setOpen(true);
    node.measureInWindow((x, y, w, h) => {
      setAnchor({ top: y + h + 6, right: Math.max(space.sm, width - (x + w)) });
      setOpen(true);
    });
  }

  function choose(item: MenuItem) {
    setOpen(false);
    // After the menu has closed, so a dialog this opens gets the focus.
    setTimeout(item.onPress, 0);
  }

  return (
    <>
      <View ref={trigger} collapsable={false}>
        <IconButton
          icon="ellipsis-horizontal"
          label={label}
          tooltipPlacement="below"
          tooltipAlign="end"
          hasPopup="menu"
          expanded={open}
          onPress={show}
        />
      </View>
      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <MenuPanel label={label} items={items} anchor={anchor} onChoose={choose} onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

// Mounted each time the menu opens, so its entrance runs every time.
function MenuPanel({
  label,
  items,
  anchor,
  onChoose,
  onClose,
}: {
  label: string;
  items: MenuItem[];
  anchor: { top: number; right: number };
  onChoose: (item: MenuItem) => void;
  onClose: () => void;
}) {
  const shown = useEntrance();
  const drop = shown.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] });
  return (
    <View style={s.layer}>
      <Animated.View
        role="menu"
        aria-label={label}
        style={[s.panel, shadow.float, { top: anchor.top, right: anchor.right, opacity: shown, transform: [{ translateY: drop }] }]}
      >
        {items.map((item) => (
          <MenuRow key={item.label} item={item} onPress={() => onChoose(item)} />
        ))}
      </Animated.View>
      {/* Tapping outside closes it. After the menu in the page, so focus
          starts on the first item; zIndex draws it underneath. */}
      <Pressable style={s.backdrop} onPress={onClose} focusable={false} aria-hidden />
    </View>
  );
}

function MenuRow({ item, onPress }: { item: MenuItem; onPress: () => void }) {
  const [hovered, setHovered] = useState(false);
  const danger = item.tone === "danger";
  return (
    <Pressable
      role="menuitem"
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [s.row, (hovered || pressed) && s.rowActive]}
    >
      {item.icon && <Ionicons name={item.icon} size={18} color={danger ? colors.danger : colors.ink} />}
      <View style={s.words}>
        <Text style={[s.label, danger && { color: colors.danger }]}>{item.label}</Text>
        {item.note && (
          <Text style={s.note} numberOfLines={1}>
            {item.note}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  layer: { flex: 1 },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 0 },
  panel: {
    position: "absolute",
    zIndex: 1,
    minWidth: 250,
    maxWidth: 320,
    paddingVertical: space.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  rowActive: { backgroundColor: colors.panel },
  words: { flexShrink: 1 },
  label: { fontSize: 15, color: colors.ink },
  note: { fontSize: 12, color: colors.inkSoft, marginTop: 1 },
});
