import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import { router } from '@/app/router';
import { QueryProvider } from '@/app/providers/query-provider';
import { ThemeProvider } from '@/app/providers/theme-provider';
import { InquiryBasketProvider } from '@/features/inquiry-basket/context/inquiry-basket-provider';
import '@/styles/globals.css';

// Every deploy renames the page files. Someone with the old site still open would ask for files that are gone,
// so load the new site instead. At most once a minute, so a real outage can't cause endless reloading.
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem('ajjoria-reloaded') ?? 0);
    if (Date.now() - last < 60_000) return;
    sessionStorage.setItem('ajjoria-reloaded', String(Date.now()));
  } catch {
    // Without storage there is no way to stop a loop, so let the error page show.
    return;
  }
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <QueryProvider>
        <InquiryBasketProvider>
          <RouterProvider router={router} />
        </InquiryBasketProvider>
      </QueryProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
