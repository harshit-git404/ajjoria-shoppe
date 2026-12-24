import { giftImage } from '@/content/catalogue/images';
import type { Collection } from '@/shared/types/catalogue';

export const collections: Collection[] = [
  {
    id: 'collection-executive-gifting',
    slug: 'executive-gifting',
    name: 'Executive Gifting',
    description:
      'Distinguished pieces for leadership tables, boardroom milestones, and high-trust business relationships.',
    narrative:
      'A considered edit for gestures that need weight without excess. Each piece is chosen for presence, restraint, and the quiet confidence expected in senior relationships.',
    tone: 'Measured, ceremonial, and deeply polished.',
    image: giftImage('heritage-tea-cabinet', 'open', 'Illustration of a gift box from Executive Gifting'),
    heroImage: giftImage('monogram-correspondence-tray', 'open', 'Illustration of a gift box from Executive Gifting'),
    productSlugs: ['heritage-tea-cabinet', 'monogram-correspondence-tray'],
    eyebrow: 'Leadership Edit',
  },
  {
    id: 'collection-employee-onboarding',
    slug: 'employee-onboarding',
    name: 'Employee Onboarding',
    description:
      'Warm, memorable welcome rituals designed for first days, new teams, and culture-led introductions.',
    narrative:
      'Built for the moment a person steps into a new chapter. This collection brings together tactile stationery, useful keepsakes, and thoughtful personalisation.',
    tone: 'Welcoming, refined, and human.',
    image: giftImage('signature-arrival-box', 'open', 'Illustration of a gift box from Employee Onboarding'),
    heroImage: giftImage('brass-desk-ritual-set', 'open', 'Illustration of a gift box from Employee Onboarding'),
    productSlugs: ['signature-arrival-box', 'brass-desk-ritual-set'],
    eyebrow: 'Welcome Edit',
  },
  {
    id: 'collection-client-appreciation',
    slug: 'client-appreciation',
    name: 'Client Appreciation',
    description:
      'Elegant, relationship-first gifting for retainers, launches, festivals, and meaningful thank-you moments.',
    narrative:
      'A collection for saying thank you with precision. It favours layered presentation, fine consumables, and keepsakes that feel personal rather than promotional.',
    tone: 'Gracious, polished, and quietly memorable.',
    image: giftImage('atelier-appreciation-chest', 'open', 'Illustration of a gift box from Client Appreciation'),
    heroImage: giftImage('festival-courtesy-trunk', 'open', 'Illustration of a gift box from Client Appreciation'),
    productSlugs: ['atelier-appreciation-chest', 'festival-courtesy-trunk'],
    eyebrow: 'Gratitude Edit',
  },
  {
    id: 'collection-wellness-culture',
    slug: 'wellness-culture',
    name: 'Wellness & Culture',
    description:
      'Care-led gifts for team wellbeing, culture rituals, retreats, and moments of pause.',
    narrative:
      'Gentle without becoming casual, this edit is built around comfort, sensorial detail, and rituals that communicate care in a sophisticated way.',
    tone: 'Soft, restorative, and composed.',
    image: giftImage('botanical-pause-hamper', 'open', 'Illustration of a gift box from Wellness & Culture'),
    heroImage: giftImage('linen-serenity-set', 'open', 'Illustration of a gift box from Wellness & Culture'),
    productSlugs: ['botanical-pause-hamper', 'linen-serenity-set'],
    eyebrow: 'Care Edit',
  },
  {
    id: 'collection-sustainable-gifting',
    slug: 'sustainable-gifting',
    name: 'Sustainable Gifting',
    description:
      'Conscious gifting with natural materials, reusable forms, and an elevated low-waste sensibility.',
    narrative:
      'Designed for brands that want their gestures to feel intentional from object to afterlife. The edit balances natural textures with premium finishing.',
    tone: 'Grounded, modern, and responsible.',
    image: giftImage('seeded-paper-welcome-set', 'open', 'Illustration of a gift box from Sustainable Gifting'),
    heroImage: giftImage('reclaimed-wood-keepsake-box', 'open', 'Illustration of a gift box from Sustainable Gifting'),
    productSlugs: ['seeded-paper-welcome-set', 'reclaimed-wood-keepsake-box'],
    eyebrow: 'Conscious Edit',
  },
];

export function getCollectionBySlug(slug: string) {
  return collections.find((collection) => collection.slug === slug);
}
