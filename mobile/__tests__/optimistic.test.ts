// Removing from the wardrobe happens on screen at once, before the server
// answers; if the server says no, or the visitor taps Undo, the piece goes
// back exactly where it was.
import type { Product } from "../src/api/client";
import { restoreItem, withoutItem } from "../src/wardrobe/optimistic";

function product(id: string): Product {
  return { id, name: id, brand: null, price: null, currency: "GBP", image_url: null, category: null, colour: null, type: null, pattern: null, description: null, colour_family: null };
}
const ids = (items: Product[]) => items.map((p) => p.id);
const abcd = ["a", "b", "c", "d"].map(product);

test("removing takes it out and remembers where it was", () => {
  const { items, removed } = withoutItem(abcd, "c");
  expect(ids(items)).toEqual(["a", "b", "d"]);
  expect(removed).toEqual({ item: abcd[2], index: 2 });
});

test("putting it back restores its place", () => {
  const { items, removed } = withoutItem(abcd, "b");
  expect(ids(restoreItem(items, removed!))).toEqual(["a", "b", "c", "d"]);
});

test("if the list shrank meanwhile, it goes back at the end", () => {
  const { removed } = withoutItem(abcd, "d");
  expect(ids(restoreItem(["a"].map(product), removed!))).toEqual(["a", "d"]);
});

test("removing something that isn't there changes nothing", () => {
  const { items, removed } = withoutItem(abcd, "zzz");
  expect(items).toBe(abcd);
  expect(removed).toBeNull();
});

test("putting back something already there doesn't duplicate it", () => {
  const { removed } = withoutItem(abcd, "a");
  expect(ids(restoreItem(abcd, removed!))).toEqual(["a", "b", "c", "d"]);
});
