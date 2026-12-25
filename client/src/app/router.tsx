import { createBrowserRouter, createMemoryRouter, Navigate } from 'react-router-dom';

import { HomePage } from '@/features/home/routes/home-page';
import { AppShell } from '@/layouts/app-shell';
import { ErrorPage, NotFoundPage } from '@/pages/system/error-page';
import { isPreview } from '@/shared/config/env';

// The preview link has one fixed address, so there the current page is kept in memory instead.
const createRouter = isPreview ? createMemoryRouter : createBrowserRouter;

// `lazy` pages download only when someone opens them, so the home page stays small.
export const router = createRouter([
  {
    path: '/',
    element: <AppShell />,
    // Shown for a moment when a visitor lands directly on a lazy page.
    HydrateFallback: () => <div className="min-h-screen bg-background" />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'services/:slug',
        lazy: async () => ({ Component: (await import('@/features/studio/routes/studio-page')).StudioPage }),
      },
      {
        path: 'your-wall',
        lazy: async () => ({ Component: (await import('@/features/photo-studio/routes/photo-studio-page')).YourWallPage }),
      },
      {
        path: 'your-ceiling',
        lazy: async () => ({ Component: (await import('@/features/photo-studio/routes/photo-studio-page')).YourCeilingPage }),
      },
      {
        path: 'collections',
        // Collections now live inside the gifting service. Old links keep working.
        element: <Navigate to="/services/gifting" replace />,
      },
      {
        path: 'collections/:slug',
        lazy: async () => ({ Component: (await import('@/pages/catalogue/collection-detail-page')).CollectionDetailPage }),
      },
      {
        path: 'product/:slug',
        lazy: async () => ({ Component: (await import('@/pages/catalogue/product-detail-page')).ProductDetailPage }),
      },
      {
        path: 'inquiry',
        lazy: async () => ({ Component: (await import('@/features/inquiry/routes/inquiry-page')).InquiryPage }),
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
