import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:4000/api/v1'),
  // Digits only, country code first, no "+": 91XXXXXXXXXX. Leave empty to fall back to email.
  VITE_WHATSAPP_NUMBER: z
    .string()
    .trim()
    .regex(/^(\d{10,15})?$/, 'VITE_WHATSAPP_NUMBER must be digits only, with the country code (example: 91XXXXXXXXXX).')
    // The owner's WhatsApp number, public on purpose. Override it in .env, or set it empty to use email.
    .default('918449228788'),
});

export const env = envSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  VITE_WHATSAPP_NUMBER: import.meta.env.VITE_WHATSAPP_NUMBER,
});

/** Built with `npm run build:preview`: a copy for a private preview link, which has one address and blocks downloads. */
export const isPreview = import.meta.env.MODE === 'preview-link';
