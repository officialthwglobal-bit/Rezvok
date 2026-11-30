import { SiteLayout } from '@/components/layout/SiteLayout.tsx';
import { HomePage } from '@/pages/HomePage.tsx';
import { NotFoundPage } from '@/pages/NotFoundPage.tsx';
import { matchRoute } from '@/router/routes.ts';
import { RouterProvider, useRouter } from '@/router/RouterProvider.tsx';
import { AdminEntryPage } from '@/systems/admin/AdminEntryPage.tsx';
import { BusinessPortalEntryPage } from '@/systems/business-portal/BusinessPortalEntryPage.tsx';
import { WorldEntryPage } from '@/systems/world/WorldEntryPage.tsx';

function ActiveRouteView() {
  const { pathname } = useRouter();
  const matched = matchRoute(pathname);

  if (!matched) {
    return <NotFoundPage pathname={pathname} />;
  }

  switch (matched.path) {
    case '/':
      return <HomePage />;
    case '/world':
      return <WorldEntryPage />;
    case '/business':
      return <BusinessPortalEntryPage />;
    case '/admin':
      return <AdminEntryPage />;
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
