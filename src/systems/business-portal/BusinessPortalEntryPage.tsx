import { SystemEntryShell } from '@/components/ui/SystemEntryShell.tsx';
import { BUSINESS_PORTAL_SYSTEM_BOUNDARY } from './index.ts';

export function BusinessPortalEntryPage() {
  return (
    <SystemEntryShell
      contextId="business"
      boundary={BUSINESS_PORTAL_SYSTEM_BOUNDARY}
      contextTagline="Merchant Operations Context"
      statusTone="success"
      notYetActiveNotice="This route establishes the merchant-facing Business Portal entry. Merchant authentication, Business Access Code verification, store dashboards, and live inventory services are not yet active; no login form is rendered until server-side authentication is implemented."
      structurePreviewTitle="Merchant Store & Catalog Workspace Deferred"
      structurePreviewDescription="Once Cloudflare Workers authentication and D1/R2 storage are provisioned, verified merchants will manage electronics SKUs, stock levels, orders, staff permissions, and 3D storefront layouts from this portal."
      readinessItems={[
        { label: 'Intended Operators', value: 'Third-party & platform store merchants' },
        { label: 'Planned Access Gate', value: 'Unique Business Access Code (RZV-XXXX-XXXX)' },
        { label: 'Workspace Scope', value: 'Stores, inventory, orders, staff, decoration' },
        { label: 'Authentication Status', value: 'Not implemented (no mock login active)' },
      ]}
      deferredModules={[
        'Server-side Business Access Code verification and merchant sessions',
        'Store management, product catalog, and real-time stock updates',
        'Merchant order fulfillment, staff roles, and storefront decoration tools',
      ]}
    />
  );
}
