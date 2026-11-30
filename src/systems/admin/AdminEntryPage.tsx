import { SystemEntryShell } from '@/components/ui/SystemEntryShell.tsx';
import { ADMIN_SYSTEM_BOUNDARY } from './index.ts';

export function AdminEntryPage() {
  return (
    <SystemEntryShell
      contextId="admin"
      boundary={ADMIN_SYSTEM_BOUNDARY}
      contextTagline="Restricted Platform Governance Context"
      statusTone="danger"
      notYetActiveNotice="This route establishes the restricted entry boundary for the Rezvok Admin Control Center, visually and structurally separated from the merchant Business Portal. Administrator sign-in, server-enforced RBAC, and global governance operations are not yet implemented."
      structurePreviewTitle="Restricted Governance Controls Not Active"
      structurePreviewDescription="Platform-wide administration requires server-side authentication, role verification, and audit logging on the shared Cloudflare Workers backend before any administrative controls are exposed."
      readinessItems={[
        { label: 'Access Boundary', value: 'Restricted to authorized platform administrators' },
        { label: 'Separation Rule', value: 'Isolated from shopper and merchant portal roles' },
        { label: 'Governance Scope', value: 'Merchant approval, zoning, store oversight' },
        { label: 'Enforcement Status', value: 'Backend RBAC unconfigured (no controls active)' },
      ]}
      deferredModules={[
        'Server-enforced administrator authentication and audit logging',
        'Merchant onboarding approval and Business Access Code management',
        'Platform-wide mall zoning, store oversight, and marketplace governance',
      ]}
    />
  );
}
