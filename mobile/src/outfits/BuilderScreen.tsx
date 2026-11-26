// The set builder, shared by two pages: /outfits/new (a fresh set) and
// /outfits/{id}/edit (a saved set, pre-filled). Two steps on one page:
//   1. Pick. The outfit strip at the top shows every row as a frame (filled,
//      empty, or ruled out by a pick); tapping one jumps to its row. Below,
//      one row of wardrobe tiles per slot: tap to pick, tap again to unpick;
//      picks move to the front of their row. A jumper or shirt shows in both
//      Top and Layer: the row you tap it in is the role it plays. The footer
//      has the total and "Review set".
//   2. Review. Name the set, see every pick head to toe, and save.
// The rules and the total are the tested functions in builder.ts; the server
// checks them all again on save. Leaving with unsaved changes asks first, and
// the back arrow on the review step goes back to picking.
import { useNavigation, useRouter } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";

import { api, type Product } from "../api/client";
import { friendlyError } from "../api/errors";
import { useAuth } from "../auth/AuthContext";
import { ProductTile } from "../components/ProductTile";
import { usePriceFormatter } from "../currencyStore";
import { colors, radius, space, styles, typography } from "../theme";
import { Button } from "../ui/Button";
import { useConfirm } from "../ui/dialog/ConfirmProvider";
import { EmptyState, ErrorState } from "../ui/EmptyState";
import { useReducedMotion } from "../ui/motion";
import { PhotoFrame } from "../ui/PhotoFrame";
import { Skeleton } from "../ui/Skeleton";
import { TileSkeleton } from "../ui/TileSkeleton";
import { useToast } from "../ui/toast/ToastProvider";
import { useDelayedFlag } from "../ui/useDelayedFlag";
import { usePageTitle } from "../ui/usePageTitle";
import {
  MAX_NAME_LENGTH,
  SLOT_LABELS,
  SLOT_ORDER,
  groupBySlot,
  isDirty,
  isPicked,
  nameProblem,
  orderRow,
  piecesProblem,
  problem,
  reviewGroups,
  selectedIds,
  selectedSlots,
  selectionFromOutfit,
  slotStatus,
  toggle,
  totalPrice,
  withSetItems,
  type Selection,
  type Slot,
} from "./builder";
import { OutfitStrip } from "./OutfitStrip";

const MAX_WIDTH = 430; // phone width; a centred column on desktop
const TILE_WIDTH = 110;
const NOTHING: { name: string; selection: Selection } = { name: "", selection: {} };

/** `outfitId` given: edit that saved set. Not given: build a new one. */
export function BuilderScreen({ outfitId }: { outfitId?: string }) {
  const { getValidToken, loading } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const confirm = useConfirm();
  const toast = useToast();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const price = usePriceFormatter();
  const columnWidth = Math.min(width, MAX_WIDTH);
  const editing = outfitId !== undefined;

  // What can be picked: the wardrobe (plus, when editing, the set's own items).
  const [choices, setChoices] = useState<Product[] | null>(null);
  const [missing, setMissing] = useState(false); // editing a set that's been deleted
  const [initial, setInitial] = useState(NOTHING); // what "nothing changed" means
  const [selection, setSelection] = useState<Selection>({});
  const [name, setName] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The review step: a second mode of the same page, not a separate address,
  // so going back (or a reload) can't lose the picks halfway.
  const [reviewing, setReviewing] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const saved = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const rowY = useRef<Partial<Record<Slot, number>>>({});
  const showSkeleton = useDelayedFlag(choices === null && !loadError && !missing);
  usePageTitle(reviewing ? "Review your set" : editing ? "Edit set" : "New set");

  async function load() {
    setLoadError(null);
    try {
      const token = await getValidToken();
      const wardrobe = (await api.wardrobe(token)).items;
      if (!editing) {
        setChoices(wardrobe);
        return;
      }
      // There's no "get one set" endpoint; the list is small, so find it there.
      const outfit = (await api.outfits(token)).outfits.find((o) => o.id === outfitId);
      if (!outfit) {
        setMissing(true);
        return;
      }
      const start = { name: outfit.name, selection: selectionFromOutfit(outfit) };
      setInitial(start);
      setName(start.name);
      setSelection(start.selection);
      setChoices(withSetItems(wardrobe, outfit));
    } catch (err) {
      setLoadError(friendlyError(err, "Couldn't load your wardrobe."));
    }
  }

  // After a reload on this page the saved session is still being checked
  // (`loading`), and there's no token yet. The tabs wait behind the start-up
  // screen; this page isn't a tab, so it waits here.
  useEffect(() => {
    if (loading) return;
    void load();
  }, [loading, outfitId]);

  useEffect(() => {
    navigation.setOptions({ title: reviewing ? "Review your set" : editing ? "Edit set" : "New set" });
  }, [navigation, reviewing, editing]);

  // Leaving (the header's back arrow, or the browser's Back): from the review
  // step, go back to picking; with unsaved changes, ask first.
  const dirty = choices !== null && isDirty(initial, { name, selection });
  usePreventRemove((dirty || reviewing) && !saving, ({ data }) => {
    if (saved.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (reviewing) {
      setReviewing(false);
      return;
    }
    void confirm({
      title: editing ? "Discard your changes?" : "Discard this set?",
      message: "Your picks won't be saved.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      tone: "danger",
    }).then((ok) => {
      if (ok) navigation.dispatch(data.action);
    });
  });

  function done() {
    // Back to the Sets tab. After a reload there's no page to go back to, so
    // go there directly instead of leaving the visitor stuck.
    if (router.canGoBack()) router.back();
    else router.replace("/outfits");
  }

  async function save() {
    setNameTouched(true);
    if (problem(selection, name) !== null) return;
    setSaving(true);
    setSaveError(null);
    try {
      const token = await getValidToken();
      const ids = selectedIds(selection);
      const slots = selectedSlots(selection);
      if (outfitId !== undefined) await api.updateOutfit(token, outfitId, name.trim(), ids, slots);
      else await api.createOutfit(token, name.trim(), ids, slots);
      saved.current = true; // lets the leave-guard step aside
      toast.show({ kind: "success", message: editing ? "Changes saved." : `Saved "${name.trim()}".` });
      done();
    } catch (err) {
      setSaveError(friendlyError(err, "Couldn't save the set. Try again."));
    } finally {
      setSaving(false);
    }
  }

  // --- The states before there's anything to pick ------------------------------
  if (missing) {
    return (
      <Shell>
        <EmptyState
          icon="help-circle-outline"
          title="This set doesn't exist any more"
          message="It may have been deleted."
          action={{ label: "Back to sets", onPress: () => router.replace("/outfits") }}
        />
      </Shell>
    );
  }
  if (loadError && choices === null) {
    return (
      <Shell>
        <ErrorState title="Couldn't load your wardrobe" message={loadError} onRetry={() => void load()} />
      </Shell>
    );
  }
  if (choices === null) {
    return <Shell>{showSkeleton ? <BuilderSkeleton /> : null}</Shell>;
  }
  if (choices.length === 0) {
    return (
      <Shell>
        <EmptyState
          icon="heart-outline"
          title="Like a few pieces first"
          message="Sets are built from your wardrobe. Tap ♥ on the feed, then come back."
          action={{ label: "Go to the feed", onPress: () => router.navigate("/feed") }}
        />
      </Shell>
    );
  }

  const rows = groupBySlot(choices);
  const total = totalPrice(selection);
  const currency = choices[0]?.currency ?? "GBP";
  const pieces = selectedIds(selection).length;
  const piecesWord = `${pieces} ${pieces === 1 ? "piece" : "pieces"}`;
  const totalText = total === null ? "—" : price(total, currency);

  // --- Step 2: review and name --------------------------------------------------
  if (reviewing) {
    const nameHint = nameTouched ? nameProblem(name) : null;
    return (
      <View style={s.screen}>
        <View style={[s.column, { width: columnWidth }]}>
          <ScrollView contentContainerStyle={s.reviewContent} keyboardShouldPersistTaps="handled">
            <View>
              <Text style={styles.label}>Name this set</Text>
              <TextInput
                style={[styles.input, s.nameInput, nameHint !== null && s.inputError]}
                value={name}
                onChangeText={setName}
                onBlur={() => setNameTouched(true)}
                onSubmitEditing={() => void save()}
                placeholder="Friday night"
                placeholderTextColor={colors.inkSoft}
                maxLength={MAX_NAME_LENGTH}
                autoFocus={!editing}
                returnKeyType="done"
                accessibilityLabel="Set name"
              />
              {nameHint && (
                <Text style={s.fieldError} role="alert">
                  {nameHint}
                </Text>
              )}
            </View>
            {reviewGroups(selection).map((group) => (
              <View key={group.slot} style={s.group}>
                <Text style={typography.eyebrow}>{group.label}</Text>
                {group.items.map((p) => (
                  <View key={p.id} style={s.reviewItem}>
                    <PhotoFrame uri={p.image_url} label={p.name} style={s.reviewPhoto} compact />
                    <View style={s.reviewWords}>
                      <Text style={typography.subheading}>{p.name}</Text>
                      {p.type && <Text style={typography.meta}>{p.type}</Text>}
                      <Text style={typography.bodyStrong}>{price(p.price, p.currency)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
          <View style={s.footer}>
            <View>
              <Text style={typography.eyebrow}>Total · {piecesWord}</Text>
              <Text style={typography.figure}>{totalText}</Text>
            </View>
            {saveError && (
              <Text style={s.fieldError} role="alert">
                {saveError}
              </Text>
            )}
            <View style={s.buttons}>
              <Button
                label="Back to edit"
                variant="secondary"
                onPress={() => setReviewing(false)}
                disabled={saving}
                style={s.flex}
              />
              <Button
                label={editing ? "Save changes" : "Save set"}
                onPress={() => void save()}
                loading={saving}
                disabled={nameHint !== null}
                style={s.flex}
              />
            </View>
          </View>
        </View>
      </View>
    );
  }

  // --- Step 1: pick -----------------------------------------------------------------
  const piecesHint = piecesProblem(selection);
  return (
    <View style={s.screen}>
      <View style={[s.column, { width: columnWidth }]}>
        {/* Stays put while the rows scroll. */}
        <View style={s.strip}>
          <OutfitStrip
            states={slotStatus(selection, rows)}
            onJump={(slot) => {
              const y = rowY.current[slot];
              if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: !reduced });
            }}
          />
        </View>
        <ScrollView ref={scroll} contentContainerStyle={s.rows}>
          {SLOT_ORDER.filter((slot) => rows[slot].length > 0).map((slot) => {
            const picked = slot === "accessory" ? (selection.accessory ?? []).length : selection[slot] ? 1 : 0;
            return (
              <View
                key={slot}
                style={s.row}
                onLayout={(e) => {
                  rowY.current[slot] = e.nativeEvent.layout.y;
                }}
              >
                <Text style={typography.eyebrow}>
                  {slot === "accessory" ? "Accessories" : SLOT_LABELS[slot]}
                  {picked > 0 ? ` · ${picked} picked` : ""}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tiles}>
                  {orderRow(rows[slot], selection, slot).map((p) => (
                    <ProductTile
                      key={p.id}
                      product={p}
                      width={TILE_WIDTH}
                      selected={isPicked(selection, slot, p)}
                      onPress={() => setSelection((current) => toggle(current, p, slot))}
                    />
                  ))}
                </ScrollView>
              </View>
            );
          })}
        </ScrollView>
        <View style={s.footer}>
          <View style={s.totalRow}>
            <View style={s.flex}>
              <Text style={typography.eyebrow}>Total · {piecesWord}</Text>
              <Text style={typography.figure}>{totalText}</Text>
            </View>
            <Button
              label="Review set"
              onPress={() => {
                setSaveError(null);
                setReviewing(true);
              }}
              disabled={piecesHint !== null}
            />
          </View>
          {piecesHint && <Text style={typography.meta}>{piecesHint}</Text>}
        </View>
      </View>
    </View>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <View style={s.screen}>
      <View style={s.shell}>{children}</View>
    </View>
  );
}

/** The builder's shape while the wardrobe loads: the strip and two rows. */
function BuilderSkeleton() {
  return (
    <View style={s.skeleton} role="progressbar" aria-busy aria-label="Loading your wardrobe">
      <View style={s.skeletonStrip}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width={48} height={72} radius={radius.sm} />
        ))}
      </View>
      {[0, 1].map((r) => (
        <View key={r} style={s.row}>
          <Skeleton width={90} height={10} />
          <View style={s.skeletonTiles}>
            {[0, 1, 2].map((i) => (
              <TileSkeleton key={i} width={TILE_WIDTH} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, alignItems: "center" },
  column: { flex: 1 },
  shell: { flex: 1, width: "100%", maxWidth: MAX_WIDTH, justifyContent: "center" },
  strip: { borderBottomWidth: 1, borderColor: colors.lineSoft },
  rows: { padding: space.lg, paddingBottom: space.xxl, gap: space.xl },
  row: { gap: space.sm },
  tiles: { gap: space.md },
  footer: { borderTopWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.sm, backgroundColor: colors.paper },
  totalRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  flex: { flex: 1 },
  buttons: { flexDirection: "row", gap: space.sm },
  reviewContent: { padding: space.lg, paddingBottom: space.xxl, gap: space.xl },
  nameInput: { fontSize: 18 },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 13, marginTop: 6 },
  group: { gap: space.md },
  reviewItem: { flexDirection: "row", gap: space.md, alignItems: "center" },
  reviewPhoto: { width: 72, height: 108, borderRadius: radius.sm },
  reviewWords: { flex: 1, gap: 2 },
  skeleton: { flex: 1, padding: space.lg, gap: space.xl },
  skeletonStrip: { flexDirection: "row", gap: space.md },
  skeletonTiles: { flexDirection: "row", gap: space.md },
});
