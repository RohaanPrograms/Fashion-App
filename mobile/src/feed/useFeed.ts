// The feed screen's brain: holds the card queue, records swipes, fetches
// batches. The decisions (what to exclude, when to prefetch, when the feed
// turns personal) are the pure, tested functions in queue.ts and progress.ts;
// this hook only connects them to React state and the network.
//
// It reports two things to the screen rather than showing them itself:
//   loadError     a batch failed and there's no card to show (the screen draws
//                 an error with "Try again"); a failed prefetch while cards
//                 remain stays silent, because the next swipe asks again
//   onSwipeError  a swipe didn't save even after the automatic retry; the
//                 screen shows a toast with a Retry that re-sends it
//   onPersonalised  the 3rd like is saved and the first batch picked for
//                 the visitor's taste has arrived (once, not on a reload)
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";

import { api, type CategoryOption, type FeedItem, type Swipe } from "../api/client";
import { friendlyError } from "../api/errors";
import { withOneRetry } from "../api/retry";
import { useAuth } from "../auth/AuthContext";
import { NO_PICKS, samePicks, type Picks } from "./filters";
import { bumpNewLikes } from "./newLikes";
import { afterLike, mergeProgress, progressFrom, type Progress } from "./progress";
import {
  advance,
  appendBatch,
  currentCard,
  emptyQueue,
  excludeIds,
  excludeIdsForReplace,
  replaceUpcoming,
  shouldPrefetch,
  upcomingCard,
  type FeedQueue,
} from "./queue";
import { useFeedResetVersion } from "./resetSignal";

// reset: start from scratch (also when the filter changes). append: the
// prefetch. replace: the personalised switch.
type LoadMode = "reset" | "append" | "replace";

export type FeedHandlers = {
  /** A swipe didn't save. `message` is already friendly; `retry` sends it again. */
  onSwipeError?: (message: string, retry: () => void) => void;
  /** The feed has just turned personal. */
  onPersonalised?: () => void;
};

function prefetchPhotos(items: FeedItem[]) {
  const urls = items.map((i) => i.product.image_url).filter((u): u is string => !!u);
  if (urls.length) Image.prefetch(urls).catch(() => {}); // a missed prefetch only costs a fade-in
}

export function useFeed(handlers: FeedHandlers = {}) {
  const { getValidToken } = useAuth();
  const [queue, setQueueState] = useState<FeedQueue>(emptyQueue);
  const [progress, setProgressState] = useState<Progress | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilterState] = useState<Picks>(NO_PICKS);
  // The filter buttons. Empty until the server answers; if it never does,
  // the feed simply shows no buttons.
  const [options, setOptions] = useState<CategoryOption[]>([]);

  // Refs hold the CURRENT values for async code: state captured inside an
  // async function is frozen at the moment it started.
  const queueRef = useRef(queue);
  const progressRef = useRef<Progress | null>(null);
  const filterRef = useRef<Picks>(NO_PICKS);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const appending = useRef(false);
  // Bumped by reset and replace. A reply that started before the bump is
  // stale (it would put old best-sellers back) and is ignored.
  const generation = useRef(0);
  // Swipes sent but not yet confirmed by the server.
  const pending = useRef(new Set<string>());

  function setQueue(next: FeedQueue) {
    queueRef.current = next;
    setQueueState(next);
  }
  function setProgress(next: Progress | null) {
    progressRef.current = next;
    setProgressState(next);
  }

  async function load(mode: LoadMode) {
    if (mode === "append") {
      if (appending.current) return;
      appending.current = true;
    }
    const mine = mode === "append" ? generation.current : ++generation.current;
    try {
      const token = await getValidToken();
      const q = queueRef.current;
      // A reset still skips swipes on their way to the server: a filter
      // change can happen a split second after a swipe.
      const exclude =
        mode === "reset"
          ? excludeIdsForReplace(emptyQueue, pending.current)
          : mode === "replace"
            ? excludeIdsForReplace(q, pending.current)
            : excludeIds(q, pending.current);
      const res = await api.feed(token, exclude, filterRef.current);
      if (mine !== generation.current) return;

      const latest = queueRef.current;
      if (mode === "reset") setQueue(appendBatch(emptyQueue, res.items));
      else setQueue(mode === "append" ? appendBatch(latest, res.items) : replaceUpcoming(latest, res.items));
      setProgress(mergeProgress(progressRef.current, progressFrom(res)));
      prefetchPhotos(res.items.slice(0, 3));
      setLoadError(null);
      if (mode === "replace") handlersRef.current.onPersonalised?.();
    } catch (err) {
      if (mine === generation.current) setLoadError(friendlyError(err, "Couldn't load your feed."));
    } finally {
      if (mode === "append") appending.current = false;
    }
  }

  // Save one swipe. A dropped connection is retried once, a second later,
  // before the visitor is told anything. Saving the same swipe twice is
  // harmless: the server goes by the latest action on each garment.
  async function save(id: string, type: Swipe) {
    try {
      const token = await getValidToken();
      await withOneRetry(() => api.interact(token, id, type));
      if (type === "like") bumpNewLikes(); // the Wardrobe tab's badge
    } catch (err) {
      handlersRef.current.onSwipeError?.(
        friendlyError(err, "Check your connection and try again."),
        () => void save(id, type)
      );
    }
  }

  async function swipe(type: Swipe) {
    const card = currentCard(queueRef.current);
    if (!card) return;
    const id = card.product.id;
    pending.current.add(id);

    const next = advance(queueRef.current);
    setQueue(next);

    let switchNow = false;
    if (type === "like" && progressRef.current) {
      const result = afterLike(progressRef.current);
      setProgress(result.progress);
      switchNow = result.switchNow;
    }
    if (!switchNow && shouldPrefetch(next, appending.current)) void load("append");

    try {
      await save(id, type);
    } finally {
      pending.current.delete(id);
    }
    // Only now does the server know about the 3rd like, so only now can it
    // rank by taste.
    if (switchNow) void load("replace");
  }

  // Start again from the server's view (used after "start over"). The
  // filter stays as it is: the feed restarts within whatever is picked.
  function reset() {
    setQueue(emptyQueue);
    setProgress(null);
    setLoadError(null);
    void load("reset");
  }

  // A new filter: drop the waiting cards and fetch ones that match. The
  // like count carries over; likes count toward your taste whatever the filter.
  function setFilter(next: Picks) {
    if (samePicks(next, filterRef.current)) return;
    filterRef.current = next;
    setFilterState(next);
    setQueue(emptyQueue);
    setLoadError(null);
    void load("reset");
  }

  useEffect(() => {
    void load("reset");
    api
      .filters()
      .then(setOptions)
      .catch(() => {}); // no buttons is fine; the feed still works
  }, []);

  // "Start over" (on the Wardrobe tab, or the feed's own "seen everything"
  // screen): begin again from best-sellers. Only a bump that happens while
  // this feed is open counts: one from before it opened is already reflected
  // in the first load.
  const resetVersion = useFeedResetVersion();
  const seenVersion = useRef(resetVersion);
  useEffect(() => {
    if (resetVersion === seenVersion.current) return;
    seenVersion.current = resetVersion;
    reset();
  }, [resetVersion]);

  return {
    card: currentCard(queue),
    nextCard: upcomingCard(queue),
    progress,
    loadError,
    exhausted: queue.exhausted && currentCard(queue) === null,
    filter,
    options,
    setFilter,
    swipe,
    retry: () => {
      setLoadError(null);
      void load(queue.items.length ? "append" : "reset");
    },
    reset,
  };
}
