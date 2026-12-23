import { createBrowserRouter, Navigate } from 'react-router-dom';

import { HomePage } from '@/features/home/routes/home-page';
import { InquiryPage } from '@/features/inquiry/routes/inquiry-page';
import { StudioPage } from '@/features/studio/routes/studio-page';
import { AppShell } from '@/layouts/app-shell';
import { CollectionDetailPage } from '@/pages/catalogue/collection-detail-page';
import { ProductDetailPage } from '@/pages/catalogue/product-detail-page';
import { ErrorPage, NotFoundPage } from '@/pages/system/error-page';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'services/:slug',
        element: <StudioPage />,
      },
      {
        path: 'collections',
        // Collections now live inside the gifting service. Old links keep working.
        element: <Navigate to="/services/gifting" replace />,
      },
      {
        path: 'collections/:slug',
        element: <CollectionDetailPage />,
      },
      {
        path: 'product/:slug',
        element: <ProductDetailPage />,
      },
      {
        path: 'inquiry',
        element: <InquiryPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
