import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { InquiryBasketContext } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { minimumQuantity, parseStoredBasket } from '@/features/inquiry-basket/lib/stored-basket';
import { parseStoredDesigns, type SavedDesign } from '@/features/studio/data/saved-design';
import type { InquiryItem } from '@/shared/types/catalogue';

const STORAGE_KEY = 'ajjoria-inquiry-basket';
const DESIGNS_KEY = 'ajjoria-designs';

const isSameDesign = (a: SavedDesign, b: SavedDesign) => a.service === b.service && a.query === b.query;

function readStoredDesigns() {
  try {
    return parseStoredDesigns(window.localStorage.getItem(DESIGNS_KEY));
  } catch {
    return [];
  }
}

function readStoredItems() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    return parseStoredBasket(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function InquiryBasketProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<InquiryItem[]>(readStoredItems);
  const [designs, setDesigns] = useState<SavedDesign[]>(readStoredDesigns);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be full or blocked in private mode; the basket still works for this visit.
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DESIGNS_KEY, JSON.stringify(designs));
    } catch {
      // Same as above: keep working without storage.
    }
  }, [designs]);

  const saveDesign = useCallback((design: SavedDesign) => {
    setDesigns((current) => (current.some((entry) => isSameDesign(entry, design)) ? current : [...current, design]));
    setIsDrawerOpen(true);
  }, []);

  const removeDesign = useCallback((design: SavedDesign) => {
    setDesigns((current) => current.filter((entry) => !isSameDesign(entry, design)));
  }, []);

  const addItem = useCallback((item: InquiryItem) => {
    setItems((currentItems) => {
      const existingItem = currentItems.find((currentItem) => currentItem.productSlug === item.productSlug);

      if (existingItem) {
        return currentItems.map((currentItem) =>
          currentItem.productSlug === item.productSlug
            ? {
                ...currentItem,
                quantity: currentItem.quantity + item.quantity,
                note: item.note ?? currentItem.note,
              }
            : currentItem,
        );
      }

      return [...currentItems, item];
    });
    setIsDrawerOpen(true);
  }, []);

  const removeItem = useCallback((productSlug: string) => {
    setItems((currentItems) => currentItems.filter((item) => item.productSlug !== productSlug));
  }, []);

  const updateQuantity = useCallback((productSlug: string, quantity: number) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.productSlug === productSlug ? { ...item, quantity: Math.max(minimumQuantity(productSlug), quantity) } : item,
      ),
    );
  }, []);

  const clearBasket = useCallback(() => {
    setItems([]);
    setDesigns([]);
  }, []);

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      items,
      designs,
      totalEntries: items.length + designs.length,
      saveDesign,
      removeDesign,
      totalItems: items.reduce((total, item) => total + item.quantity, 0),
      isDrawerOpen,
      addItem,
      removeItem,
      updateQuantity,
      clearBasket,
      openDrawer,
      closeDrawer,
    }),
    [addItem, clearBasket, closeDrawer, designs, isDrawerOpen, items, openDrawer, removeDesign, removeItem, saveDesign, updateQuantity],
  );

  return <InquiryBasketContext.Provider value={value}>{children}</InquiryBasketContext.Provider>;
}
