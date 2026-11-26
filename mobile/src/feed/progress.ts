// How far the visitor is from a personalised feed. Below 3 likes the server
// ranks by best-sellers; from the 3rd like on, by similarity to their taste.
// The app counts likes itself so it can switch the moment the 3rd one is
// saved, rather than waiting for the next batch at card 11.

import type { FeedResponse } from "../api/client";

export type Progress = { personalised: boolean; likes: number; likesNeeded: number };

/** The server's likes_needed is the TOTAL it takes (3), not how many are left. */
export function progressFrom(res: FeedResponse): Progress {
  return {
    personalised: res.personalised,
    likes: res.likes,
    likesNeeded: res.personalised ? 0 : Math.max(0, res.likes_needed - res.likes),
  };
}

/** A reply fetched before the latest likes were saved must not undo them. */
export function mergeProgress(local: Progress | null, server: Progress): Progress {
  if (!local || server.likes >= local.likes) return server;
  return local;
}

export function afterLike(p: Progress): { progress: Progress; switchNow: boolean } {
  if (p.personalised) {
    return { progress: { ...p, likes: p.likes + 1 }, switchNow: false };
  }
  const likesNeeded = Math.max(0, p.likesNeeded - 1);
  const personalised = likesNeeded === 0;
  return {
    progress: { personalised, likes: p.likes + 1, likesNeeded },
    switchNow: personalised,
  };
}

export function progressLabel(p: Progress | null): string {
  if (!p) return "";
  if (p.personalised) return `Personalised from your ${p.likes} ${p.likes === 1 ? "like" : "likes"}`;
  return `Best-sellers for now · like ${p.likesNeeded} more to personalise`;
}

/** Likes it takes to personalise: the server's rule (it sends this total as
 *  likes_needed). Drawn as this many dots in the feed's header. */
export const LIKES_TO_PERSONALISE = 3;

export type ProgressBadge = {
  filled: number; // dots filled in, out of `total`
  total: number;
  personalised: boolean;
  label: string; // beside the dots, drawn in capitals: "Like 2 more" / "For you"
  description: string; // the whole sentence, for screen readers
};

/** The feed header's progress: dots that fill as likes count. */
export function progressBadge(p: Progress | null): ProgressBadge | null {
  if (!p) return null;
  const total = LIKES_TO_PERSONALISE;
  if (p.personalised) {
    return { filled: total, total, personalised: true, label: "For you", description: progressLabel(p) };
  }
  return {
    filled: Math.max(0, total - p.likesNeeded),
    total,
    personalised: false,
    label: `Like ${p.likesNeeded} more`,
    description: progressLabel(p),
  };
}
