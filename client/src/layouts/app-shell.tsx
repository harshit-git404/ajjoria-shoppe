import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';

import logoMark from '@/assets/branding/logo.png';
import { contactEmail, createContactUrl, whatsappLabel } from '@/features/contact/contact-channel';
import { InquiryDrawer } from '@/features/inquiry-basket/components/inquiry-drawer';
import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { services } from '@/features/studio/data/services';

const links = [...services.map((service) => ({ to: `/services/${service.slug}`, label: service.name })), { to: '/your-wall', label: 'Try on your wall' }];

function Brand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Ajjoria home">
      <img src={logoMark} alt="" width={1074} height={622} className="h-8 w-auto object-contain md:h-9" />
      <span className="font-display text-[28px] leading-none text-primary">Ajjoria</span>
    </Link>
  );
}

export function AppShell() {
  const { openDrawer, totalEntries } = useInquiryBasket();
  const { key } = useLocation();
  // Remember which page the menu was opened on. Navigating changes the key, which closes the menu by itself.
  const [menuKey, setMenuKey] = useState<string | null>(null);
  const menuOpen = menuKey === key;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[67px] max-w-[1600px] items-center justify-between gap-6 px-4 md:px-8">
          <Brand />
          <nav aria-label="Services" className="hidden items-center gap-6 xl:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `whitespace-nowrap border-b py-1 text-sm ${isActive ? 'border-secondary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-primary'}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={openDrawer} className="flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-white px-4 text-sm font-semibold text-primary hover:border-secondary">
              My project
              {totalEntries > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-xs text-secondary-foreground">{totalEntries}</span>
              ) : null}
            </button>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuKey(menuOpen ? null : key)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-white xl:hidden"
            >
              <span aria-hidden className="material-symbols-outlined">{menuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav id="site-menu" aria-label="Services" className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-border bg-background px-4 pb-6 xl:hidden">
            {[...links, { to: '/#contact', label: 'Contact' }].map((item) => (
              <Link key={item.to} to={item.to} className="block border-b border-border py-3.5 font-display text-xl text-primary">
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <main className="relative">
        <Outlet />
      </main>
      <footer className="bg-[#f5f3f2]">
        <div className="container-luxury grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Brand />
            <p className="max-w-xs text-sm leading-6 text-muted-foreground">Complete home interiors from Dehradun. Everything except the construction.</p>
          </div>
          <nav aria-label="All services" className="grid gap-2.5 text-sm">
            {links.map((link) => (
              <Link key={link.to} to={link.to} className="text-primary hover:underline">{link.label}</Link>
            ))}
          </nav>
          <div className="grid content-start gap-2.5 text-sm">
            <Link to="/#contact" className="text-primary hover:underline">Contact</Link>
            {whatsappLabel ? (
              <a href={createContactUrl('Hello Ajjoria, I would like to know more.')} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                WhatsApp {whatsappLabel}
              </a>
            ) : null}
            <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">{contactEmail}</a>
            <span className="text-muted-foreground">Dehradun, India</span>
          </div>
        </div>
      </footer>
      <InquiryDrawer />
      {/* Every first page load has the key 'default', so without the path one page would inherit another's scroll. */}
      <ScrollRestoration getKey={(location) => (location.key === 'default' ? location.pathname : location.key)} />
    </div>
  );
}
