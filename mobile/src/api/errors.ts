// Every failure the visitor sees goes through friendlyError: plain words they
// can act on, never a server address, raw data or a developer's message.
//
//   no connection (status 0)  -> "You're offline, or FitFeed can't be reached…"
//   401                       -> the session has ended
//   429                       -> the server's sentence, or "too many tries"
//   500 and up                -> "FitFeed is having trouble…"
//   other refusals (4xx)      -> the server's own sentence when it is one
//                                (our API writes them for people: "Only one
//                                bag per set…"), otherwise the screen's fallback
import type { ApiError } from "./client";

const OFFLINE = "You're offline, or FitFeed can't be reached. Check your connection and try again.";
const SESSION_ENDED = "Your session has ended. Log in again to continue.";
const TOO_MANY = "Too many tries just now. Wait a minute and try again.";
const SERVER_TROUBLE = "FitFeed is having trouble right now. Try again in a moment.";

function isApiError(err: unknown): err is ApiError {
  const e = err as Partial<ApiError> | null;
  return !!e && typeof e === "object" && typeof e.status === "number" && typeof e.detail === "string";
}

/** A message we can show as it is: a short sentence, not data or a link. */
function plainSentence(detail: string): string | null {
  const d = detail.trim();
  if (d.length === 0 || d.length > 200) return null;
  if (/https?:\/\//i.test(d) || /^[[{]/.test(d)) return null;
  return d;
}

/** The words to show for `err`; `fallback` says what was being attempted. */
export function friendlyError(err: unknown, fallback: string): string {
  if (!isApiError(err)) return fallback;
  if (err.status === 0) return OFFLINE;
  if (err.status === 401) return SESSION_ENDED;
  if (err.status === 429) return plainSentence(err.detail) ?? TOO_MANY;
  if (err.status >= 500) return SERVER_TROUBLE;
  if (err.status >= 400) return plainSentence(err.detail) ?? fallback;
  return fallback;
}
