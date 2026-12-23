import { z } from 'zod';

import { getProductBySlug } from '@/data/products';
import type { InquiryItem } from '@/shared/types/catalogue';

const storedItemSchema = z.object({
  productSlug: z.string(),
  quantity: z.number().int().positive(),
  note: z.string().optional(),
});

export function minimumQuantity(productSlug: string) {
  return getProductBySlug(productSlug)?.minQuantity ?? 1;
}

/**
 * localStorage is outside our control (old versions of the site, browser extensions, manual edits),
 * so it is checked like any other untrusted input. Bad entries are dropped instead of crashing the page.
 */
export function parseStoredBasket(raw: string | null): InquiryItem[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.flatMap((entry) => {
      const result = storedItemSchema.safeParse(entry);

      if (!result.success || !getProductBySlug(result.data.productSlug)) {
        return [];
      }

      return [{ ...result.data, quantity: Math.max(result.data.quantity, minimumQuantity(result.data.productSlug)) }];
    });
  } catch {
    return [];
  }
}
