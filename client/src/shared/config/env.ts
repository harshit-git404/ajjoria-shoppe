import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:4000/api/v1'),
  // Digits only, country code first, no "+": 91XXXXXXXXXX. Leave empty to fall back to email.
  VITE_WHATSAPP_NUMBER: z
    .string()
    .trim()
    .regex(/^(\d{10,15})?$/, 'VITE_WHATSAPP_NUMBER must be digits only, with the country code (example: 91XXXXXXXXXX).')
    .default(''),
});

export const env = envSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  VITE_WHATSAPP_NUMBER: import.meta.env.VITE_WHATSAPP_NUMBER,
});
