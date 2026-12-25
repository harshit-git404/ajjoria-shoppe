import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { ResponsiveImage } from '@/components/media/responsive-image';
import { products } from '@/data/products';
import { contactChannel } from '@/features/contact/contact-channel';
import { trackCatalogueEvent } from '@/features/analytics/analytics';
import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { createBasketInquiryUrl } from '@/features/inquiry-basket/lib/basket-inquiry';
import { designPath, summarizeDesign } from '@/features/studio/data/saved-design';

export function InquiryDrawer() {
  const { clearBasket, closeDrawer, designs, isDrawerOpen, items, removeDesign, removeItem, totalEntries, updateQuantity } = useInquiryBasket();
  const inquiryUrl = createBasketInquiryUrl(items, designs);

  useEffect(() => {
    document.body.style.overflow = isDrawerOpen ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeDrawer, isDrawerOpen]);

  return (
    // inert: while closed, the off-screen drawer can't be reached with Tab or by screen readers.
    <div inert={!isDrawerOpen} className={isDrawerOpen ? 'pointer-events-auto fixed inset-0 z-[70]' : 'pointer-events-none fixed inset-0 z-[70]'}>
      <button
        type="button"
        aria-label="Close project"
        onClick={closeDrawer}
        className={`absolute inset-0 bg-primary/30 backdrop-blur-[2px] transition-opacity duration-500 ${
          isDrawerOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        aria-label="My project"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[#fbf9f7] transition-transform duration-500 ease-out ${
          isDrawerOpen ? 'translate-x-0 shadow-[0_24px_80px_rgba(19,33,29,0.22)]' : 'translate-x-full'
        }`}
      >
        <div className="border-b border-border px-6 py-6 md:px-8">
          <div className="flex items-start justify-between gap-5">
            <h2 className="font-display text-3xl leading-tight text-primary">My project</h2>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close project"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-primary hover:border-secondary hover:bg-white"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
          {totalEntries === 0 ? (
            <div className="space-y-5 py-12">
              <p className="text-sm leading-7 text-muted-foreground">
                Nothing here yet. Design a kitchen, a wall or a whole room, add it here, and send everything to us in one message.
              </p>
              <Link
                to="/#services"
                onClick={closeDrawer}
                className="inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold uppercase tracking-[0.16em] text-primary-foreground"
              >
                Choose a service
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {designs.map((design) => {
                const summary = summarizeDesign(design);

                if (!summary) {
                  return null;
                }

                return (
                  <article key={designPath(design)} className="border-b border-border pb-5">
                    <Link to={designPath(design)} onClick={closeDrawer} className="font-display text-xl text-primary hover:text-secondary">
                      {summary.service.name}
                    </Link>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{summary.choices.map((choice) => choice.value).join(', ')}</p>
                    <div className="mt-3 flex gap-6 text-sm font-semibold">
                      <Link to={designPath(design)} onClick={closeDrawer} className="text-primary underline underline-offset-4">
                        Edit design
                      </Link>
                      <button type="button" onClick={() => removeDesign(design)} className="text-muted-foreground hover:text-primary">
                        Remove
                      </button>
                    </div>
                  </article>
                );
              })}
              {items.map((item) => {
                const product = products.find((entry) => entry.slug === item.productSlug);

                if (!product) {
                  return null;
                }

                return (
                  <article key={item.productSlug} className="border-b border-border pb-5">
                    <div className="grid grid-cols-[92px_1fr] gap-4">
                      <ResponsiveImage image={product.images[0]} className="h-28 w-full rounded-[0.75rem] object-cover" sizes="92px" />
                      <div className="min-w-0 space-y-3">
                        <div>
                          <Link to={`/product/${product.slug}`} onClick={closeDrawer} className="font-display text-xl text-primary hover:text-secondary">
                            {product.name}
                          </Link>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center rounded-full border border-border bg-white/80">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.slug, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              aria-label={`Decrease quantity for ${product.name}`}
                              className="flex h-9 w-9 items-center justify-center text-primary disabled:opacity-30"
                            >
                              <span className="material-symbols-outlined text-[18px]">remove</span>
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={9999}
                              value={item.quantity}
                              onChange={(event) => updateQuantity(product.slug, Math.min(9999, Math.floor(Number(event.target.value)) || 1))}
                              aria-label={`Quantity for ${product.name}`}
                              className="w-12 bg-transparent text-center text-sm font-semibold text-primary [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.slug, item.quantity + 1)}
                              aria-label={`Increase quantity for ${product.name}`}
                              className="flex h-9 w-9 items-center justify-center text-primary"
                            >
                              <span className="material-symbols-outlined text-[18px]">add</span>
                            </button>
                          </div>
                          <button type="button" onClick={() => removeItem(product.slug)} className="text-xs uppercase tracking-[0.14em] text-muted-foreground hover:text-primary">
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border bg-white/55 px-6 py-6 md:px-8">
          <div className="mb-5 flex items-center justify-between text-sm">
            <span className="uppercase tracking-[0.14em] text-muted-foreground">Saved so far</span>
            <span className="font-semibold text-primary">{totalEntries}</span>
          </div>
          <div className="grid gap-3">
            <a
              href={inquiryUrl}
              target={contactChannel === 'whatsapp' ? '_blank' : undefined}
              rel="noreferrer"
              onClick={() => trackCatalogueEvent('whatsapp_cta_clicked', { itemCount: totalEntries, source: 'inquiry_drawer' })}
              className="rounded-full bg-primary px-5 py-4 text-center text-sm font-semibold uppercase tracking-[0.16em] text-primary-foreground hover:-translate-y-0.5"
            >
              {contactChannel === 'whatsapp' ? 'Send on WhatsApp' : 'Send by email'}
            </a>
            <button
              type="button"
              onClick={closeDrawer}
              className="rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold uppercase tracking-[0.16em] text-primary hover:border-secondary"
            >
              Continue browsing
            </button>
            {totalEntries > 0 ? (
              <button type="button" onClick={clearBasket} className="text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-primary">
                Clear project
              </button>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}
