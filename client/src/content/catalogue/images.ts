import type { CatalogueImage } from '@/shared/types/catalogue';

/** Pictures of a product's gift box: `open` shows the contents, `closed` the wrapping. */
export function giftImage(productSlug: string, view: 'open' | 'closed', alt: string): CatalogueImage {
  return { src: `/looks/gift-${productSlug}-${view}.webp`, alt, width: 1500, height: 1000 };
}
