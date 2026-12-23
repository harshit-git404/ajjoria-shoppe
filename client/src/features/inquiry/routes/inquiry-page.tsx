import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';

export function InquiryPage() {
  const { openDrawer } = useInquiryBasket();

  useEffect(() => {
    openDrawer();
  }, [openDrawer]);

  return (
    <div className="section-spacing">
      <section className="container-luxury max-w-3xl space-y-6">
        <h1 className="section-heading text-primary">Everything you saved, in one brief.</h1>
        <p className="text-base leading-8 text-muted-foreground">
          Your saved designs and gifts are in the panel on the right. Send them together and we reply with next steps.
        </p>
        <Link to="/#services" className="inline-flex rounded-full bg-primary px-6 py-4 text-sm font-semibold uppercase tracking-[0.16em] text-primary-foreground">
          Continue browsing
        </Link>
      </section>
    </div>
  );
}
