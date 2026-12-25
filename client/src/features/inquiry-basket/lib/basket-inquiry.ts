import { getProductBySlug } from '@/data/products';
import { createContactUrl } from '@/features/contact/contact-channel';
import { designPath, summarizeDesign, type SavedDesign } from '@/features/studio/data/saved-design';
import { isPreview } from '@/shared/config/env';
import type { InquiryItem } from '@/shared/types/catalogue';

export function createBasketInquiryMessage(items: InquiryItem[], designs: SavedDesign[]) {
  const lines = ['Hello Ajjoria,', '', 'I would like a quote for my project.'];

  for (const design of designs) {
    const summary = summarizeDesign(design);

    if (summary) {
      lines.push('', summary.service.name.toUpperCase());
      const measures = summary.measures.filter((measure) => !summary.choices.some((choice) => choice.label === measure.label));
      lines.push(...[...summary.choices, ...measures].map(({ label, value }) => `${label}: ${value}`));
      if (!isPreview) lines.push(`See the design: ${window.location.origin}${designPath(design)}`);
    }
  }

  const gifts = items.flatMap((item) => {
    const product = getProductBySlug(item.productSlug);
    return product ? [`${product.name}: ${item.quantity} pieces`] : [];
  });

  if (gifts.length > 0) {
    lines.push('', 'READY GIFTS', ...gifts);
  }

  if (designs.length === 0 && gifts.length === 0) {
    lines.push('', 'I would like help choosing where to start.');
  }

  lines.push('', 'My area in Dehradun:', 'When I want to start:');
  return lines.join('\n');
}

export const createBasketInquiryUrl = (items: InquiryItem[], designs: SavedDesign[]) =>
  createContactUrl(createBasketInquiryMessage(items, designs), 'Ajjoria project inquiry');
