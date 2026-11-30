import { SystemEntryShell } from '@/components/ui/SystemEntryShell.tsx';
import { WORLD_SYSTEM_BOUNDARY } from './index.ts';

export function WorldEntryPage() {
  return (
    <SystemEntryShell
      contextId="world"
      boundary={WORLD_SYSTEM_BOUNDARY}
      contextTagline="Player-Facing 3D Mall Context"
      statusTone="info"
      notYetActiveNotice="This route establishes the player-facing navigation entry and dark spatial framing for Rezvok World. The Babylon.js 3D viewport, player controller, interactive storefronts, and live electronics catalog are deferred to later authorized phases."
      structurePreviewTitle="3D Viewport & Mall Scene Stage Not Yet Mounted"
      structurePreviewDescription="When authorized, this surface will host the full-viewport Babylon.js mall atrium, singleplayer movement controls for desktop and Android browsers, and live electronics storefront inspection."
      readinessItems={[
        { label: 'Target Surface', value: 'Singleplayer 3D Shopping Mall' },
        { label: 'Planned 3D Engine', value: 'Babylon.js (not yet installed)' },
        { label: 'Initial Category', value: 'Electronics (platform & merchant stores)' },
        { label: 'Multiplayer Status', value: 'Deferred beyond initial release' },
      ]}
      deferredModules={[
        'Babylon.js 3D rendering engine and multi-floor mall environment',
        'Singleplayer character customization and navigation controls',
        'Live storefront product browsing and real payment checkout',
      ]}
    />
  );
}
