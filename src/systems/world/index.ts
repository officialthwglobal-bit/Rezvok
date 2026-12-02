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
  developmentStatus: 'Mega Mall masterplan & streaming foundation active (L1/L2 prototype mounted)',
  scopeSummary:
    'Singleplayer-first 3D Mega Mall experience (B1 + L1–L8 spatial masterplan, multi-floor districts, zone-based streaming foundation, and future third-party merchant storefronts).',
  plannedCapabilities: [
    'Integrated B1 + L1–L8 Mega Mall navigation powered by Babylon.js',
    'Zone-based streaming, LOD management, and deterministic GPU disposal',
    'Third-party merchant storefronts and authenticated checkout',
  ],
};
