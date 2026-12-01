import { act, renderHook } from "@testing-library/react";
import { products } from "@/lib/products";
import { FAVORITES_STORAGE_KEY, FavoritesProvider, useFavorites } from "./FavoritesProvider";

const [first, second] = products;

function renderFavorites() {
  return renderHook(() => useFavorites(), { wrapper: FavoritesProvider }).result;
}

describe("favorites", () => {
  beforeEach(() => window.localStorage.clear());

  it("starts with nothing saved", () => {
    const favorites = renderFavorites();
    products.forEach((product) => expect(favorites.current.isFavorite(product.id)).toBe(false));
  });

  it("saves a product on the first toggle and removes it on the second", () => {
    const favorites = renderFavorites();
    act(() => favorites.current.toggle(first.id));
    expect(favorites.current.isFavorite(first.id)).toBe(true);
    expect(favorites.current.isFavorite(second.id)).toBe(false);
    act(() => favorites.current.toggle(first.id));
    expect(favorites.current.isFavorite(first.id)).toBe(false);
  });

  it("keeps saved favorites across a reload", () => {
    const favorites = renderFavorites();
    act(() => favorites.current.toggle(first.id));
    expect(JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]")).toEqual([first.id]);

    const reloaded = renderFavorites();
    expect(reloaded.current.isFavorite(first.id)).toBe(true);
    expect(reloaded.current.isFavorite(second.id)).toBe(false);
  });

  it("forgets a favorite after it is removed and the page reloads", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([first.id]));
    const favorites = renderFavorites();
    expect(favorites.current.isFavorite(first.id)).toBe(true);
    act(() => favorites.current.toggle(first.id));

    expect(renderFavorites().current.isFavorite(first.id)).toBe(false);
  });

  it("ignores unreadable stored data", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, "not json");
    const favorites = renderFavorites();
    products.forEach((product) => expect(favorites.current.isFavorite(product.id)).toBe(false));
  });
});
