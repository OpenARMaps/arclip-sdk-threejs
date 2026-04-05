import type { ARLibApi } from '@web-ar-studio/ar-clip-three';

type VPSPosition = {
    x?: number;
    y?: number;
    z?: number;
};

type VPSLocalizedPayload = {
    localisation?: {
        vpsPosition?: VPSPosition;
    };
};

export interface VPSController {
    activate(): void;
    deactivate(): void;
    handleVPSReady(data?: string | null): void;
    handleVPSLocalized(data?: string | null): void;
    handleVPSError(data?: string | null): void;
    handleVPSSessionIdUpdated(data?: string | null): void;
}

export function createVPSController({ arLib }: { arLib: ARLibApi | null }): VPSController {
    const vpsSettings = {
        serverUrl: "https://api.openarmaps.org/api/v1",
        locationsIds: [],   // empty = auto-search entire OpenARMaps network
        type: "mobile",
        gps: false,
        maxFailsCount: 5
    };
    let lastKnownPosition: VPSPosition | null = null;

    function activate(): void {
        arLib?.vps?.SetupVPS(JSON.stringify(vpsSettings));
    }

    function deactivate(): void {
        arLib?.vps?.StopVPS();
    }

    function handleVPSReady(_data?: string | null): void {
        arLib?.vps?.StartVPS();
    }

    function handleVPSLocalized(data?: string | null): void {
        if (!data) {
            return;
        }
        try {
            const vpsData = JSON.parse(data) as VPSLocalizedPayload;
            const position = vpsData.localisation?.vpsPosition;
            if (position) {
                updateVPSPosition(position);
            }
        }
        catch {
            // ignore malformed payloads
        }
    }

    function handleVPSError(_data?: string | null): void {
        // reserved for future use
    }

    function handleVPSSessionIdUpdated(_data?: string | null): void {
        // reserved for future use
    }

    function updateVPSPosition(position: VPSPosition): void {
        lastKnownPosition = position;
    }

    return {
        activate,
        deactivate,
        handleVPSReady,
        handleVPSLocalized,
        handleVPSError,
        handleVPSSessionIdUpdated
    };
}
