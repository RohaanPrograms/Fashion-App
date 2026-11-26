// A tiny wrapper around fetch() for talking to the FastAPI backend.
// Every network call in the app goes through here so error handling and
// headers live in one place.

import { API_BASE_URL } from "../config";
import { filterQuery, type Picks } from "../feed/filters";

// Shapes returned by the backend's /v1/auth endpoints.
// These mirror the Pydantic models in backend/app/schemas/auth.py.
// is_anonymous: true for a guest (an account with no email yet).
export type UserOut = { id: string; email?: string | null; is_anonymous: boolean };

export type Session = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in?: number | null;
};

export type AuthResponse = { user: UserOut; session: Session | null };

// Shapes returned by /v1/feed and friends. They mirror backend/app/schemas/
// products.py and feed.py.
export type Product = {
  id: string;
  name: string;
  brand: string | null;
  price: number | null;
  currency: string;
  image_url: string | null;
  category: string | null;
  colour: string | null;
  type: string | null; // "Vest top"
  pattern: string | null; // "Solid"
  description: string | null; // H&M's one sentence about it
  colour_family: string | null; // "Beige" for "Light Beige": the wardrobe's Colour filter
};

// Why a card was picked. "popular": a best-seller (before 3 likes).
// "similar": close to your taste; because_of is the liked item it's nearest
// to. "explore": a deliberate wildcard from your top 100.
export type Reason = {
  kind: "popular" | "similar" | "explore";
  similarity: number | null;
  because_of: { id: string; name: string } | null;
};

export type FeedItem = { product: Product; reason: Reason };

// The three swipe buttons: ✕, "Not sure", ♡.
export type Swipe = "like" | "dislike" | "skip";

// Everything the user has liked, most recent first (GET /v1/wardrobe).
export type Wardrobe = { count: number; items: Product[] };

// A saved set (an outfit). Mirrors backend/app/schemas/outfits.py.
// total_price is computed by the server on every read (sum of known prices;
// null if none is known), so it can't go stale.
export type OutfitItem = { slot: string; product: Product };
export type Outfit = {
  id: string;
  name: string;
  items: OutfitItem[];
  total_price: number | null;
  currency: string;
};

// The buttons above the feed, from GET /v1/feed/filters (backend/app/recs/filters.py).
export type TypeOption = { key: string; label: string };
export type CategoryOption = { key: string; label: string; types: TypeOption[] };

export type FeedResponse = {
  personalised: boolean;
  likes: number;
  likes_needed: number;
  items: FeedItem[];
};

// What we actually keep on the device between app launches.
//
// `expires_at` is the wall-clock time (epoch milliseconds) at which the access
// token stops being accepted. The backend sends a *duration* (`expires_in`,
// e.g. 3600 seconds), which is useless after the app is closed and reopened —
// so we convert it to a fixed point in time the moment we receive it.
export type StoredSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
};

// Supabase access tokens last an hour; fall back to that if the server
// doesn't say, so we never treat a token as valid forever.
const DEFAULT_EXPIRES_IN_SECONDS = 3600;

export function toStoredSession(res: AuthResponse): StoredSession | null {
  if (!res.session) return null;
  const lifetimeSeconds = res.session.expires_in ?? DEFAULT_EXPIRES_IN_SECONDS;
  return {
    access_token: res.session.access_token,
    refresh_token: res.session.refresh_token,
    expires_at: Date.now() + lifetimeSeconds * 1000,
  };
}

// A predictable error we throw when the backend responds with a non-2xx status.
export type ApiError = { status: number; detail: string };

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string; // Bearer token for authenticated endpoints
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws for network-level failures (server down, wrong IP, no
    // wifi). The address helps developers, not visitors, so it goes to the
    // console during development only; screens use friendlyError (errors.ts).
    if (__DEV__) console.warn(`Could not reach the API at ${API_BASE_URL}`);
    throw { status: 0, detail: "" } as ApiError;
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON: an error page from the hosting service in front of the API
    // (a 502, say). Keep its status, so a 502/503/504 is still retried, and
    // drop the page itself. A success that isn't JSON counts as server trouble.
    throw { status: res.ok ? 502 : res.status, detail: "" } as ApiError;
  }

  if (!res.ok) {
    // Our API writes its refusals as sentences for people ("Only one bag per
    // set…"). FastAPI's own checks send a list of field errors instead; that
    // isn't for people, so it's left out and the screen's fallback words show.
    const sent = (data as { detail?: unknown } | null)?.detail;
    throw { status: res.status, detail: typeof sent === "string" ? sent : "" } as ApiError;
  }

  return data as T;
}

export const api = {
  // Not used by the app at the moment: accounts are made by "saving" a guest
  // (upgradeStart/upgradeVerify below). Kept because a traditional
  // confirm-by-link sign-up may come back once the web app has a public
  // address.
  signup: (email: string, password: string) =>
    request<AuthResponse>("/v1/auth/signup", {
      method: "POST",
      body: { email, password },
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/v1/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  refresh: (refreshToken: string) =>
    request<AuthResponse>("/v1/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken },
    }),

  me: (token: string) => request<UserOut>("/v1/auth/me", { token }),

  // Start a guest session: a real account with no email. The server allows
  // 5 per network per hour, so the app saves and reuses the one it gets.
  anonymous: () => request<AuthResponse>("/v1/auth/anonymous", { method: "POST" }),

  // "Save your wardrobe", step 1: Supabase emails a one-time code to this address.
  upgradeStart: (token: string, email: string) =>
    request<{ email: string }>("/v1/auth/upgrade/start", {
      method: "POST",
      token,
      body: { email },
    }),

  // Step 2: the code turns the guest into a normal account. Same account id,
  // so every like and set is kept. Returns a fresh session.
  upgradeVerify: (token: string, email: string, code: string) =>
    request<AuthResponse>("/v1/auth/upgrade/verify", {
      method: "POST",
      token,
      body: { email, code },
    }),

  // The next 10 cards. `exclude` = cards the server can't know we already
  // have (on screen, waiting, or swiped but not yet saved). Max 50.
  // `picks` narrows them to some categories / garment types, taking turns.
  feed: (token: string, exclude: string[] = [], picks: Picks = []) =>
    request<FeedResponse>(
      `/v1/feed?limit=10${exclude.map((id) => `&exclude=${encodeURIComponent(id)}`).join("")}${filterQuery(picks)}`,
      { token }
    ),

  // The categories and garment types the feed can be filtered by. Public.
  filters: () => request<CategoryOption[]>("/v1/feed/filters"),

  // Record a swipe. A like also puts the garment in the wardrobe. A skip
  // ("Not sure") only hides it for the next 25 cards; it says nothing about taste.
  interact: (token: string, productId: string, type: Swipe) =>
    request<unknown>("/v1/interactions", {
      method: "POST",
      token,
      body: { product_id: productId, type },
    }),

  wardrobe: (token: string) => request<Wardrobe>("/v1/wardrobe", { token }),

  // Leaves the wardrobe but still counts as a like; may return to the feed
  // after 20 more swipes.
  removeFromWardrobe: (token: string, productId: string) =>
    request<unknown>(`/v1/wardrobe/${encodeURIComponent(productId)}`, { method: "DELETE", token }),

  // "Start over": deletes every swipe, so the wardrobe empties and the feed
  // goes back to best-sellers. Saved sets are kept.
  startOver: (token: string) => request<{ deleted: number }>("/v1/interactions", { method: "DELETE", token }),

  outfits: (token: string) => request<{ outfits: Outfit[] }>("/v1/outfits", { token }),

  // The server re-checks every rule (src/outfits/builder.ts mirrors them) and
  // answers 422 with a plain-words reason if one is broken.
  // `slots`: the row each item is in (same order), so a jumper or shirt keeps
  // the role chosen for it (Top or Layer).
  createOutfit: (token: string, name: string, productIds: string[], slots?: string[]) =>
    request<Outfit>("/v1/outfits", { method: "POST", token, body: { name, product_ids: productIds, slots } }),

  // Edit a saved set: new name and items, the same rules as creating one.
  updateOutfit: (token: string, outfitId: string, name: string, productIds: string[], slots?: string[]) =>
    request<Outfit>(`/v1/outfits/${encodeURIComponent(outfitId)}`, {
      method: "PUT",
      token,
      body: { name, product_ids: productIds, slots },
    }),

  // Deletes the set only; its items stay in the wardrobe.
  deleteOutfit: (token: string, outfitId: string) =>
    request<unknown>(`/v1/outfits/${encodeURIComponent(outfitId)}`, { method: "DELETE", token }),

  // Step 3: give the now-verified account a password, so it can log in.
  setPassword: (token: string, password: string) =>
    request<null>("/v1/auth/password", { method: "POST", token, body: { password } }),
};
