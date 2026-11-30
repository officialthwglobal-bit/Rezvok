import { SystemSurface } from '../../shared/domain/entities.ts';
import { ADMIN_SYSTEM_BOUNDARY } from './admin/index.ts';
import { BUSINESS_PORTAL_SYSTEM_BOUNDARY } from './business-portal/index.ts';
import { WORLD_SYSTEM_BOUNDARY, type SystemBoundaryDescriptor } from './world/index.ts';

export const REZVOK_SYSTEM_BOUNDARIES: readonly SystemBoundaryDescriptor[] = [
  WORLD_SYSTEM_BOUNDARY,
  BUSINESS_PORTAL_SYSTEM_BOUNDARY,
  ADMIN_SYSTEM_BOUNDARY,
] as const;

export function getSystemBoundary(surface: SystemSurface): SystemBoundaryDescriptor {
  const match = REZVOK_SYSTEM_BOUNDARIES.find((item) => item.id === surface);
  if (!match) {
    throw new Error(`Unknown Rezvok system surface: ${surface}`);
  }
  return match;
}
