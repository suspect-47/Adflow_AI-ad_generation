// Holds the user's selected items (trends or ads) for batch remixing.
import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";
import { toast } from "sonner";

export type RemixItem =
  | {
      kind: "trend";
      id: string;
      title: string;
      thumbnail: string | null;
      platform?: string | null;
      hashtags?: string[];
      creator?: string | null;
      views?: string | number | null;
    }
  | {
      kind: "ad";
      id: string;
      title: string; // headline
      thumbnail: string | null; // image_url
      body?: string | null;
      cta?: string | null;
    };

const MAX_CART = 5;

interface RemixCartCtx {
  items: RemixItem[];
  has: (id: string) => boolean;
  toggle: (item: RemixItem) => void;
  add: (item: RemixItem) => boolean;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
  max: number;
}

const Ctx = createContext<RemixCartCtx | null>(null);

export const RemixCartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<RemixItem[]>([]);

  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const add = useCallback(
    (item: RemixItem) => {
      let added = false;
      setItems((prev) => {
        if (prev.some((i) => i.id === item.id)) return prev;
        if (prev.length >= MAX_CART) {
          toast.error(`Max ${MAX_CART} items per remix`);
          return prev;
        }
        added = true;
        return [...prev, item];
      });
      return added;
    },
    []
  );

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const toggle = useCallback(
    (item: RemixItem) => {
      setItems((prev) => {
        if (prev.some((i) => i.id === item.id)) return prev.filter((i) => i.id !== item.id);
        if (prev.length >= MAX_CART) {
          toast.error(`Max ${MAX_CART} items per remix`);
          return prev;
        }
        return [...prev, item];
      });
    },
    []
  );

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, has, add, remove, toggle, clear, count: items.length, max: MAX_CART }),
    [items, has, add, remove, toggle, clear]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useRemixCart = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRemixCart must be used inside RemixCartProvider");
  return ctx;
};
