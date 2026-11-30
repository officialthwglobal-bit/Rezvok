import { lazy, Suspense } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout.tsx';
import { LoadingState, PageContainer } from '@/design-system/index.ts';
import { HomePage } from '@/pages/HomePage.tsx';
import { NotFoundPage } from '@/pages/NotFoundPage.tsx';
import { matchRoute } from '@/router/routes.ts';
import { RouterProvider, useRouter } from '@/router/RouterProvider.tsx';
import { AdminEntryPage } from '@/systems/admin/AdminEntryPage.tsx';
import { BusinessPortalEntryPage } from '@/systems/business-portal/BusinessPortalEntryPage.tsx';
import { LauncherPage } from '@/systems/launcher/LauncherPage.tsx';

const WorldEntryPage = lazy(() => import('@/systems/world/WorldEntryPage.tsx'));

function WorldRouteFallback() {
  return (
    <div className="flex min-h-screen items-center bg-[#0b0e14] py-16">
      <PageContainer>
        <LoadingState
          inverted
          label="Loading Rezvok Mega Mall"
          detail="Loading the Babylon.js engine and active Rezvok World scene module."
        />
      </PageContainer>
    </div>
  );
}

function ActiveRouteView() {
  const { pathname } = useRouter();
  const matched = matchRoute(pathname);

  if (!matched) {
    return <NotFoundPage pathname={pathname} />;
  }

  switch (matched.path) {
    case '/':
      return <LauncherPage />;
    case '/world':
      return (
        <Suspense fallback={<WorldRouteFallback />}>
          <WorldEntryPage />
        </Suspense>
      );
    case '/business':
      return <BusinessPortalEntryPage />;
    case '/admin':
      return <AdminEntryPage />;
    case '/overview':
      return <HomePage />;
  }
}

export default function App() {
  return (
    <RouterProvider>
      <SiteLayout>
        <ActiveRouteView />
      </SiteLayout>
    </RouterProvider>
  );
}
