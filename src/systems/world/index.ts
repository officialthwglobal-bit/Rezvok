import { SystemSurface } from '../../../shared/domain/entities.ts';

/**
 * Rezvok World — Frontend System Boundary.
 * Reserved for the Phase 1+ Babylon.js 3D mall exploration and storefront client.
 */

export interface SystemBoundaryDescriptor {
  readonly id: SystemSurface;
  readonly name: string;
  readonly routeBase: '/world' | '/business' | '/admin';
  readonly audience: string;
  readonly developmentStatus: string;
  readonly scopeSummary: string;
  readonly plannedCapabilities: readonly string[];
}

export const WORLD_SYSTEM_BOUNDARY: SystemBoundaryDescriptor = {
  id: SystemSurface.World,
  name: 'Rezvok World',
  routeBase: '/world',
  audience: 'Shoppers & Explorers',
  developmentStatus: 'Multi-level lobby & circulation prototype active',
  scopeSummary:
    'Singleplayer-first 3D shopping mall experience with multi-floor commercial zones, interactive storefronts, and real electronics catalog browsing.',
  plannedCapabilities: [
    'Multi-floor 3D mall navigation powered by Babylon.js',
    'Platform-owned and third-party merchant storefronts',
    'Real electronics product inspection and order checkout',
  ],
};
