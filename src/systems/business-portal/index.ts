import { SystemSurface } from '../../../shared/domain/entities.ts';
import type { SystemBoundaryDescriptor } from '../world/index.ts';

/**
 * Rezvok Business Portal — Frontend System Boundary.
 * Reserved for third-party and platform merchant operations.
 */

export const BUSINESS_PORTAL_SYSTEM_BOUNDARY: SystemBoundaryDescriptor = {
  id: SystemSurface.BusinessPortal,
  name: 'Rezvok Business Portal',
  routeBase: '/business',
  audience: 'Merchants & Store Staff',
  developmentStatus: 'Landing shell · Merchant services deferred',
  scopeSummary:
    'Dedicated merchant management system protected by unique Business Access Codes for store configuration, catalog, inventory, orders, staff, and storefront decoration.',
  plannedCapabilities: [
    'Business Access Code verification and server-side merchant RBAC',
    'Electronics catalog publishing, pricing, and inventory control',
    'Order fulfillment, staff permissions, and 3D storefront decoration',
  ],
};
