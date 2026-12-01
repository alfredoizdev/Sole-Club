"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type FavoritesContextValue = {
  isFavorite: (productId: string) => boolean;
  toggle: (productId: string) => void;
};

export const FAVORITES_STORAGE_KEY = "sole-club:favorites";

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function readStoredFavorites(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);

  // Read saved favorites after mount so server and first client render match.
  useEffect(() => {
    const stored = readStoredFavorites();
    if (stored.length > 0) setIds((current) => new Set([...stored, ...current]));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...ids]));
    } catch {
      // Storage unavailable (private mode, quota): keep favorites in memory only.
    }
  }, [ids, loaded]);

  const toggle = useCallback((productId: string) => {
    setIds((current) => {
      const next = new Set(current);
      if (!next.delete(productId)) next.add(productId);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ isFavorite: (productId: string) => ids.has(productId), toggle }),
    [ids, toggle],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const favorites = useContext(FavoritesContext);
  if (!favorites) throw new Error("useFavorites must be used inside <FavoritesProvider>");
  return favorites;
}
