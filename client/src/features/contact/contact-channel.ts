import { env } from '@/shared/config/env';

export const contactEmail = 'ajjoria.shoppe@gmail.com';

const number = env.VITE_WHATSAPP_NUMBER;

/** Shown to people: "+91 84492 28788". Empty when no number is set. */
export const whatsappLabel = number.replace(/^(91)(\d{5})(\d{5})$/, '+$1 $2 $3');

export const contactChannel: 'whatsapp' | 'email' = number ? 'whatsapp' : 'email';

/**
 * Every lead leaves the site through this one function, so changing where leads go is a one-line change.
 * WhatsApp needs the number in the link; without it, WhatsApp asks the visitor to pick one of their own contacts.
 */
export function createContactUrl(message: string, subject = 'Ajjoria inquiry') {
  if (contactChannel === 'whatsapp') {
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

export function openContactUrl(message: string, subject?: string) {
  const url = createContactUrl(message, subject);

  if (contactChannel === 'whatsapp') {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    window.location.href = url;
  }
}
