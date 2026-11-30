import { SystemSurface } from '../../../shared/domain/entities.ts';
import type { SystemBoundaryDescriptor } from '../world/index.ts';

/**
 * Rezvok Admin Control Center — Frontend System Boundary.
 * Reserved for protected global platform administration.
 */

export const ADMIN_SYSTEM_BOUNDARY: SystemBoundaryDescriptor = {
  id: SystemSurface.AdminControlCenter,
  name: 'Rezvok Admin Control Center',
  routeBase: '/admin',
  audience: 'Platform Administrators',
  developmentStatus: 'Landing shell · Admin services deferred',
  scopeSummary:
    'Protected global administration boundary for platform governance, merchant onboarding approval, mall zoning, and store oversight.',
  plannedCapabilities: [
    'Server-enforced platform administrator authentication and authorization',
    'Merchant onboarding review, Business Access Code issuance, and store governance',
    'Mall floor layout, commercial zone assignment, and marketplace policy controls',
  ],
};
