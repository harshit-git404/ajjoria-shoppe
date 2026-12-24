/**
 * The gift box shown for each ready-made product, written as choices for the gifting 3D studio.
 * `npm run looks -- gift-` photographs these into public/looks. Replace the pictures with real photos when you have them.
 */
export const giftDesigns: Record<string, Record<string, string>> = {
  'heritage-tea-cabinet': { contents: 'tea', box: 'walnut', ribbon: 'brass', filler: 'ivory', object: 'forest', mood: 'day' },
  'monogram-correspondence-tray': { contents: 'desk', box: 'ink', ribbon: 'brass', filler: 'sand', object: 'ink', mood: 'day' },
  'signature-arrival-box': { contents: 'desk', box: 'ivory', ribbon: 'forest', filler: 'sage', object: 'forest', mood: 'day' },
  'brass-desk-ritual-set': { contents: 'desk', box: 'charcoal', ribbon: 'mustard', filler: 'ivory', object: 'mustard', mood: 'day' },
  'atelier-appreciation-chest': { contents: 'home', box: 'walnut', ribbon: 'forest', filler: 'ivory', object: 'forest', mood: 'evening' },
  'festival-courtesy-trunk': { contents: 'home', box: 'clay', ribbon: 'brass', filler: 'ivory', object: 'mustard', mood: 'evening' },
  'botanical-pause-hamper': { contents: 'tea', box: 'sage', ribbon: 'ivory', filler: 'sand', object: 'ivory', mood: 'day' },
  'linen-serenity-set': { contents: 'home', box: 'sand', ribbon: 'ivory', filler: 'ivory', object: 'ivory', mood: 'day' },
  'seeded-paper-welcome-set': { contents: 'desk', box: 'oak', ribbon: 'sage', filler: 'sand', object: 'sage', mood: 'day' },
  'reclaimed-wood-keepsake-box': { contents: 'home', box: 'teak', ribbon: 'sand', filler: 'sand', object: 'sage', mood: 'day' },
};

/** Opens the studio with this product's box already chosen. */
export const giftDesignPath = (productSlug: string) => `/services/gifting?${new URLSearchParams({ ...giftDesigns[productSlug], lid: 'open' })}`;
