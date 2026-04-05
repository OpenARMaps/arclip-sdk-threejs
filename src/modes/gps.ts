import type { ARLibApi } from '@web-ar-studio/ar-clip-three';

type LocationData = {
    latitude?: number;
    longitude?: number;
    altitude?: number;
    speed?: number;
    course?: number;
    timestamp?: number;
};

type HeadingData = {
    trueHeading?: number;
    magneticHeading?: number;
    headingAccuracy?: number;
    timestamp?: number;
};

export interface GPSController {
    activate(): void;
    deactivate(): void;
    createInfoDisplay(): void;
    handleLocationUpdate(data?: string | null): void;
    handleHeadingUpdate(data?: string | null): void;
    updateHeadingIndicator(heading: number): void;
}

export function createGPSController({ arLib }: { arLib: ARLibApi | null }): GPSController {
    let gpsInfoDisplay: HTMLDivElement | null = null;
    let currentGPSData: LocationData | null = null;
    let currentHeadingData: HeadingData | null = null;

    function activate(): void {
        arLib?.location?.watchPosition();
        arLib?.location?.startHeadingUpdates();
        showGPSInfoDisplay();
    }

    function deactivate(): void {
        arLib?.location?.clearWatch();
        arLib?.location?.stopHeadingUpdates();
        hideGPSInfoDisplay();
        currentGPSData = null;
        currentHeadingData = null;
    }

    function createInfoDisplay(): void {
        if (gpsInfoDisplay) {
            return;
        }
        const container = document.createElement('div');
        container.id = 'gpsInfoDisplay';
        container.style.cssText = `
        position: fixed;
        top: 80px;
        left: 20px;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 15px;
        border-radius: 10px;
        font-family: 'Courier New', monospace;
        font-size: 14px;
        line-height: 1.4;
        z-index: 1003;
        min-width: 300px;
        display: none;
    `;
        document.body.appendChild(container);
        gpsInfoDisplay = container;
    }

    function handleLocationUpdate(data?: string | null): void {
        if (!data) {
            return;
        }
        try {
            const locationData = JSON.parse(data) as LocationData;
            if (locationData.latitude !== undefined && locationData.longitude !== undefined) {
                updateGPSPosition(locationData);
            }
        }
        catch {
            // ignore malformed payloads
        }
    }

    function handleHeadingUpdate(data?: string | null): void {
        if (!data) {
            return;
        }
        try {
            currentHeadingData = JSON.parse(data) as HeadingData;
            updateGPSInfoDisplay();
        }
        catch {
            // ignore malformed payloads
        }
    }

    function updateHeadingIndicator(heading: number): void {
        currentHeadingData = { trueHeading: heading };
        updateGPSInfoDisplay();
    }

    function updateGPSPosition(locationData: LocationData): void {
        currentGPSData = locationData;
        updateGPSInfoDisplay();
    }

    function updateGPSInfoDisplay(): void {
        if (!gpsInfoDisplay) {
            return;
        }
        let infoText = '<strong>GPS Info:</strong><br><br>';
        if (currentGPSData) {
            infoText += `<strong>Coordinates:</strong><br>`;
            infoText += `Latitude: ${currentGPSData.latitude !== undefined ? currentGPSData.latitude.toFixed(6) : 'N/A'}°<br>`;
            infoText += `Longitude: ${currentGPSData.longitude !== undefined ? currentGPSData.longitude.toFixed(6) : 'N/A'}°<br>`;
            infoText += `Altitude: ${(currentGPSData.altitude || 0).toFixed(2)} m<br>`;
            infoText += `Speed: ${(currentGPSData.speed || 0).toFixed(2)} m/s<br>`;
            infoText += `Course: ${(currentGPSData.course || 0).toFixed(1)}°<br>`;
            infoText += `Time: ${currentGPSData.timestamp ? new Date(currentGPSData.timestamp * 1000).toLocaleTimeString() : 'N/A'}<br><br>`;
        }
        else {
            infoText += `<strong>Coordinates:</strong> No data<br><br>`;
        }
        if (currentHeadingData) {
            infoText += `<strong>Compass:</strong><br>`;
            infoText += `Heading: ${currentHeadingData.trueHeading !== undefined ? currentHeadingData.trueHeading.toFixed(1) : 'N/A'}°<br>`;
            infoText += `Magnetic: ${currentHeadingData.magneticHeading !== undefined ? currentHeadingData.magneticHeading.toFixed(1) : 'N/A'}°<br>`;
            infoText += `Accuracy: ${currentHeadingData.headingAccuracy !== undefined ? currentHeadingData.headingAccuracy.toFixed(1) : 'N/A'}°<br>`;
            infoText += `Time: ${currentHeadingData.timestamp ? new Date(currentHeadingData.timestamp * 1000).toLocaleTimeString() : 'N/A'}<br>`;
        }
        else {
            infoText += `<strong>Compass:</strong> No data<br>`;
        }
        gpsInfoDisplay.innerHTML = infoText;
    }

    function showGPSInfoDisplay(): void {
        if (!gpsInfoDisplay) {
            createInfoDisplay();
        }
        if (gpsInfoDisplay) {
            gpsInfoDisplay.style.display = 'block';
        }
    }

    function hideGPSInfoDisplay(): void {
        if (gpsInfoDisplay) {
            gpsInfoDisplay.style.display = 'none';
        }
    }

    return {
        activate,
        deactivate,
        createInfoDisplay,
        handleLocationUpdate,
        handleHeadingUpdate,
        updateHeadingIndicator
    };
}
