import { useState } from 'react';
import type { FormEvent } from 'react';

import { contactChannel, contactEmail, createContactUrl, openContactUrl } from '@/features/contact/contact-channel';
import { copyText } from '@/shared/lib/copy-text';

const fieldClass =
  'w-full border-0 border-b border-border bg-transparent px-0 py-3 text-base text-primary focus:border-[#c8a46b] focus:outline-none';
const labelClass = 'text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground';

export function ContactForm({ topics }: { topics?: string[] }) {
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Without this line the browser does its default: reload the page and throw the typed text away.
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? '').trim();
    const message = [
      'Hello Ajjoria,',
      '',
      read('message'),
      '',
      ...[
        ['Name', read('name')],
        ['Phone', read('phone')],
        ['Email', read('email')],
        ['Service', read('topic')],
        ['Area in Dehradun', read('area')],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`),
    ].join('\n');

    setSentMessage(message);
    setCopied(false);
    openContactUrl(message, `Project inquiry from ${read('name')}`);
  }

  return (
    <form onSubmit={handleSubmit} className="luxury-panel space-y-8 rounded-[0.5rem] p-6 md:p-12">
      <div className="grid gap-8 md:grid-cols-2">
        <label className="block space-y-2.5">
          <span className={labelClass}>Name</span>
          <input name="name" type="text" required autoComplete="name" className={fieldClass} />
        </label>
        <label className="block space-y-2.5">
          <span className={labelClass}>Phone</span>
          <input name="phone" type="tel" required autoComplete="tel" className={fieldClass} />
        </label>
        <label className="block space-y-2.5">
          <span className={labelClass}>Email (optional)</span>
          <input name="email" type="email" autoComplete="email" className={fieldClass} />
        </label>
        <label className="block space-y-2.5">
          <span className={labelClass}>Area in Dehradun</span>
          <input name="area" type="text" autoComplete="address-level3" className={fieldClass} />
        </label>
      </div>
      {topics ? (
        <label className="block space-y-2.5">
          <span className={labelClass}>What do you need?</span>
          <select name="topic" className={fieldClass}>
            {topics.map((topic) => (
              <option key={topic}>{topic}</option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="block space-y-2.5">
        <span className={labelClass}>Tell us about your requirement</span>
        <textarea name="message" rows={4} required className={`${fieldClass} resize-none`} />
      </label>
      <button
        type="submit"
        className="w-full rounded-[0.2rem] bg-primary px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_18px_35px_rgba(19,33,29,0.14)] hover:-translate-y-0.5 hover:bg-[#24332f]"
      >
        {contactChannel === 'whatsapp' ? 'Continue on WhatsApp' : 'Continue by email'}
      </button>
      {sentMessage ? (
        <div role="status" className="space-y-3 text-sm leading-6 text-muted-foreground">
          <p>
            Your message is ready in {contactChannel === 'whatsapp' ? 'WhatsApp' : 'your email app'}. Press send there to
            reach us. Nothing opened?{' '}
            {contactChannel === 'whatsapp' ? (
              <>
                <a href={createContactUrl(sentMessage)} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">
                  Open WhatsApp
                </a>
                , or copy
              </>
            ) : (
              'Copy'
            )}{' '}
            the message and email it to{' '}
            <a href={`mailto:${contactEmail}`} className="underline">
              {contactEmail}
            </a>
            .
          </p>
          <button
            type="button"
            className="font-semibold text-primary underline"
            onClick={() => void copyText(sentMessage).then(() => setCopied(true))}
          >
            {copied ? 'Copied' : 'Copy message'}
          </button>
        </div>
      ) : null}
    </form>
  );
}
