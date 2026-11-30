import { ArrowLeft } from 'lucide-react';
import { ErrorState, LinkButton, PageContainer } from '@/design-system/index.ts';

export function NotFoundPage({ pathname }: { readonly pathname: string }) {
  return (
    <PageContainer size="narrow" className="py-16 sm:py-24">
      <ErrorState
        code={`404 · ${pathname}`}
        title="Route not found"
        description="This path is not part of the active Rezvok Shopping Mall navigation routes. Return to the official website entry to access Rezvok World, the Business Portal, or the Admin Control Center."
        action={
          <LinkButton to="/" variant="primary" size="md">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Overview</span>
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
