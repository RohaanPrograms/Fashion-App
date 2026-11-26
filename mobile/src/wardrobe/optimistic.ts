// Removing from the wardrobe happens on screen at once, before the server
// answers, so the tap feels instant ("optimistic"). If the server says no, or
// the visitor taps Undo, the piece goes back exactly where it was.
import type { Product } from "../api/client";

export type Removed = { item: Product; index: number };

export function withoutItem(items: Product[], id: string): { items: Product[]; removed: Removed | null } {
  const index = items.findIndex((p) => p.id === id);
  if (index === -1) return { items, removed: null };
  return { items: [...items.slice(0, index), ...items.slice(index + 1)], removed: { item: items[index], index } };
}

export function restoreItem(items: Product[], removed: Removed): Product[] {
  if (items.some((p) => p.id === removed.item.id)) return items; // already back
  const at = Math.min(removed.index, items.length);
  return [...items.slice(0, at), removed.item, ...items.slice(at)];
}
