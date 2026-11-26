// The feed's card stack: the card on screen, with the next one already drawn
// underneath. Drag the top card sideways with a finger or the mouse: it
// follows, tilts, and shows LIKE or NOPE. Let go past a third of its width, or
// flick it, and it flies off and counts; anything less springs back. The ✕ ↷ ♥
// buttons and the arrow keys fly it off the same way, through the `swipe`
// handle, so every way of deciding looks and feels the same.
//
// Built with React Native's own PanResponder (it follows a finger or mouse)
// and Animated (it moves things smoothly), so no extra libraries. With
// "reduce motion" on there's no tilt, flight or growing: the card fades.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, type ReactNode, type Ref } from "react";
import { Animated, PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from "react-native";

import type { FeedItem, Swipe } from "../api/client";
import { colors, radius, space } from "../theme";
import { motion, nativeDriver, useReducedMotion } from "../ui/motion";
import { cardPhotoSize } from "./cardLayout";
import { swipeDecision } from "./swipe";

export type SwipeDeckHandle = { swipe: (type: Swipe) => void };

/** How strongly each stamp shows on the top card while it's dragged (0 to 1). */
export type Stamps = { like: Animated.AnimatedInterpolation<number>; nope: Animated.AnimatedInterpolation<number> };

/** For the card underneath: how much of its text to show (0 to 1). Its photo
 *  shows from the start, but its name only fades in as the top card is pulled
 *  away, so the two cards' words never run into each other. */
export type Reveal = Animated.AnimatedInterpolation<number> | Animated.Value | null;

type Props = {
  top: FeedItem;
  next: FeedItem | null;
  space: { width: number; height: number };
  onDecide?: (type: Swipe) => void; // the moment it's decided (the heart pops)
  onSwipe: (type: Swipe) => void; // once the card has left
  renderCard: (item: FeedItem, isTop: boolean, stamps: Stamps | null, reveal: Reveal) => ReactNode;
};

// Browser-only: a grab cursor, no text selection while dragging, and
// "touch-action: pan-y", which tells a phone's browser that sideways finger
// drags here are ours (it may still scroll up and down). Without it, the
// browser can claim the drag for its own gestures and cancel the swipe.
// React Native's types only list "auto" and "pointer" cursors, hence the cast.
const WEB_DRAG = (Platform.OS === "web" ? { cursor: "grab", userSelect: "none", touchAction: "pan-y" } : {}) as ViewStyle;

export const SwipeDeck = forwardRef(function SwipeDeck(
  { top, next, space, onDecide, onSwipe, renderCard }: Props,
  ref: Ref<SwipeDeckHandle>
) {
  const topLayer = useRef<SwipeDeckHandle>(null);
  // 0 → 1 as the top card is dragged toward a decision; the card underneath
  // grows from 95% to full size, so the stack feels like one object.
  const progress = useRef(new Animated.Value(0)).current;
  useImperativeHandle(ref, () => ({ swipe: (type) => topLayer.current?.swipe(type) }), []);

  // A keyed list, so when the top card leaves, the one underneath keeps its
  // place in React (and its loaded photo) as it becomes the top.
  const layers = next ? [next, top] : [top];
  return (
    <View style={s.deck}>
      {layers.map((item) => {
        const isTop = item === top;
        return (
          <Layer
            key={item.product.id}
            ref={isTop ? topLayer : undefined}
            item={item}
            isTop={isTop}
            space={space}
            progress={progress}
            onDecide={onDecide}
            onSwipe={onSwipe}
            renderCard={renderCard}
          />
        );
      })}
    </View>
  );
});

type LayerProps = {
  item: FeedItem;
  isTop: boolean;
  space: { width: number; height: number };
  progress: Animated.Value;
  onDecide?: (type: Swipe) => void;
  onSwipe: (type: Swipe) => void;
  renderCard: Props["renderCard"];
};

const Layer = forwardRef(function Layer(
  { item, isTop, space, progress, onDecide, onSwipe, renderCard }: LayerProps,
  ref: Ref<SwipeDeckHandle>
) {
  const reduced = useReducedMotion();
  const pan = useRef(new Animated.Value(0)).current; // sideways
  const drop = useRef(new Animated.Value(0)).current; // downwards ("Not sure")
  const fade = useRef(new Animated.Value(1)).current;
  const busy = useRef(false); // flying off: ignore further swipes
  const width = cardPhotoSize(space).width;
  // The latest values, for the drag handlers made once below.
  const live = useRef({ isTop, width, reduced, onDecide, onSwipe });
  live.current = { isTop, width, reduced, onDecide, onSwipe };

  // On becoming the top card, start level, and drive the card underneath.
  useEffect(() => {
    if (!isTop) return;
    progress.setValue(0);
    const id = pan.addListener(({ value }) => {
      const w = live.current.width;
      progress.setValue(w > 0 ? Math.min(1, Math.abs(value) / (w / 3)) : 0);
    });
    return () => pan.removeListener(id);
  }, [isTop, pan, progress]);

  function leave(type: Swipe) {
    if (busy.current) return;
    busy.current = true;
    live.current.onDecide?.(type);
    const done = () => live.current.onSwipe(type);
    if (live.current.reduced) {
      Animated.timing(fade, { toValue: 0, duration: motion.fast, useNativeDriver: nativeDriver }).start(done);
      return;
    }
    if (type === "skip") {
      Animated.parallel([
        Animated.timing(drop, { toValue: 40, duration: motion.base, easing: motion.exit, useNativeDriver: nativeDriver }),
        Animated.timing(fade, { toValue: 0, duration: motion.base, easing: motion.exit, useNativeDriver: nativeDriver }),
      ]).start(done);
      return;
    }
    const direction = type === "like" ? 1 : -1;
    Animated.timing(pan, {
      toValue: direction * Math.max(live.current.width, 300) * 1.6,
      duration: motion.slow,
      easing: motion.exit,
      useNativeDriver: nativeDriver,
    }).start(done);
  }
  useImperativeHandle(ref, () => ({ swipe: leave }));

  const springBack = () => Animated.spring(pan, { toValue: 0, friction: 6, useNativeDriver: nativeDriver }).start();

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Only a clearly sideways drag moves the card, so taps on ⓘ and
        // scrolling the ⓘ panel still work.
        onMoveShouldSetPanResponder: (_, g) =>
          live.current.isTop && !busy.current && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
        onPanResponderMove: (_, g) => pan.setValue(g.dx),
        onPanResponderRelease: (_, g) => {
          const decision = swipeDecision(g.dx, g.vx, live.current.width);
          if (decision) leave(decision);
          else springBack();
        },
        onPanResponderTerminate: springBack,
        onPanResponderTerminationRequest: () => false,
      }),
    [pan]
  );

  const w = Math.max(width, 100);
  const rotate = pan.interpolate({ inputRange: [-w, 0, w], outputRange: ["-10deg", "0deg", "10deg"] });
  const like = pan.interpolate({ inputRange: [0, w * 0.25], outputRange: [0, 1], extrapolate: "clamp" });
  const nope = pan.interpolate({ inputRange: [-w * 0.25, 0], outputRange: [1, 0], extrapolate: "clamp" });
  const grow = progress.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] });
  // The card underneath keeps its words hidden until the top card is most of
  // the way to a decision, so the two names never run into each other.
  const revealText = progress.interpolate({ inputRange: [0.7, 1], outputRange: [0, 1], extrapolate: "clamp" });

  const moving = isTop
    ? { opacity: fade, transform: [{ translateX: pan }, { translateY: drop }, { rotate: reduced ? "0deg" : rotate }] }
    : { transform: [{ scale: reduced ? 1 : grow }] };

  return (
    <Animated.View
      style={[s.layer, isTop && WEB_DRAG, moving]}
      {...(isTop ? responder.panHandlers : {})}
      pointerEvents={isTop ? "auto" : "none"}
      aria-hidden={!isTop}
    >
      {renderCard(item, isTop, isTop ? { like, nope } : null, isTop ? null : revealText)}
    </Animated.View>
  );
});

/** The LIKE and NOPE stamps on the photo, fading in as the card is dragged. */
export function SwipeStamps({ stamps }: { stamps: Stamps }) {
  return (
    <>
      <Animated.View pointerEvents="none" aria-hidden style={[s.stamp, s.stampLike, { opacity: stamps.like }]}>
        <Text style={[s.stampText, { color: colors.accent }]}>LIKE</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" aria-hidden style={[s.stamp, s.stampNope, { opacity: stamps.nope }]}>
        <Text style={[s.stampText, { color: colors.ink }]}>NOPE</Text>
      </Animated.View>
    </>
  );
}

const s = StyleSheet.create({
  deck: { flex: 1, alignSelf: "stretch" },
  layer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  stamp: {
    position: "absolute",
    top: 60, // below the ⓘ button
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderWidth: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.veil,
  },
  stampLike: { left: 20, borderColor: colors.accent, transform: [{ rotate: "-12deg" }] },
  stampNope: { right: 20, borderColor: colors.ink, transform: [{ rotate: "12deg" }] },
  stampText: { fontSize: 28, fontWeight: "800", letterSpacing: 2 },
});
