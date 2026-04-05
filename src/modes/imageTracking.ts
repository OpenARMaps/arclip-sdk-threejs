import * as THREE from 'three';
import type { ARLibApi } from '@web-ar-studio/ar-clip-three';

type ImageTrackingInfo = {
    name: string;
    trackingState: 'Update' | 'Remove' | string;
    transform: number[];
    sizeXmeters: number;
    sizeZmeters: number;
};

type TrackedImagesArrayUpdate = {
    names?: string[];
};

export interface ImageTrackingController {
    activate(): void;
    deactivate(): void;
    preloadTrackingImages(): void;
    handleImageTrackingUpdate(data?: string | null): void;
    handleImagesUpdate(data?: string | null): void;
    handleTrackedImagesArrayUpdate(data?: string | null): void;
    setImageTrackingButton(button: HTMLButtonElement | null): void;
}

export function createImageTrackingController({
    arLib,
    getScene
}: {
    arLib: ARLibApi | null;
    getScene: () => THREE.Scene | undefined;
}): ImageTrackingController {
    let imageTrackingEnabled = false;
    let imagesLoaded = false;
    const trackedImages = new Map<string, THREE.Mesh>();
    let imageTrackingButton: HTMLButtonElement | null = null;

    function activate(): void {
        if (!imagesLoaded) {
            return;
        }
        imageTrackingEnabled = true;
        arLib?.tracking?.EnableImageTracking();
    }

    function deactivate(): void {
        imageTrackingEnabled = false;
        arLib?.tracking?.DisableTracking();
        const scene = getScene();
        if (!scene) {
            trackedImages.clear();
            return;
        }
        trackedImages.forEach(mesh => {
            scene.remove(mesh);
        });
        trackedImages.clear();
    }

    function preloadTrackingImages(): void {
        const trackingImageData = {
            name: "MyImage",
            url: "https://cdn.web-ar.studio/12/242507/media/image/2025-04-0812.14.44_1744218808876.jpg",
            physicalWidth: 0.1
        };
        arLib?.tracking?.AddTrackingImage(JSON.stringify(trackingImageData));
        const trackingImageData2 = {
            name: "MyImage2",
            url: "https://cdn.mobile.web-ar.studio/demo-assets/mariel_1.jpg",
            physicalWidth: 0.1
        };
        arLib?.tracking?.AddTrackingImage(JSON.stringify(trackingImageData2));
    }

    function handleImageTrackingUpdate(data?: string | null): void {
        if (!imageTrackingEnabled || !data) {
            return;
        }
        try {
            const imagesInfo = JSON.parse(data) as ImageTrackingInfo[];
            updateTrackedImages(imagesInfo);
        }
        catch {
            // ignore malformed payloads
        }
    }

    function handleTrackedImagesArrayUpdate(data?: string | null): void {
        if (!data) {
            return;
        }
        try {
            const imagesArrayData = JSON.parse(data) as TrackedImagesArrayUpdate;
            if (imagesArrayData.names && imagesArrayData.names.length > 0) {
                enableImageTrackingButton();
            }
        }
        catch {
            // ignore malformed payloads
        }
    }

    function handleImagesUpdate(_data?: string | null): void {
        // reserved for future use
    }

    function setImageTrackingButton(button: HTMLButtonElement | null): void {
        imageTrackingButton = button;
        if (imagesLoaded) {
            enableImageTrackingButton();
        }
    }

    function enableImageTrackingButton(): void {
        if (!imageTrackingButton) {
            return;
        }
        imageTrackingButton.disabled = false;
        imageTrackingButton.textContent = 'Image Tracking';
        imagesLoaded = true;
    }

    function updateTrackedImages(imagesInfo: ImageTrackingInfo[]): void {
        const scene = getScene();
        if (!scene) {
            return;
        }
        imagesInfo.forEach(imageInfo => {
            switch (imageInfo.trackingState) {
                case "Update": {
                    if (!trackedImages.has(imageInfo.name)) {
                        const imageMesh = createImageMesh(imageInfo);
                        if (imageMesh) {
                            trackedImages.set(imageInfo.name, imageMesh);
                            scene.add(imageMesh);
                        }
                    }
                    else {
                        const existingMesh = trackedImages.get(imageInfo.name);
                        if (existingMesh) {
                            updateImageMesh(existingMesh, imageInfo);
                        }
                    }
                    break;
                }
                case "Remove": {
                    const meshToRemove = trackedImages.get(imageInfo.name);
                    if (meshToRemove) {
                        scene.remove(meshToRemove);
                        trackedImages.delete(imageInfo.name);
                    }
                    break;
                }
                default:
                    break;
            }
        });
    }

    function createImageMesh(imageInfo: ImageTrackingInfo): THREE.Mesh | null {
        try {
            const geometry = new THREE.PlaneGeometry(imageInfo.sizeXmeters, imageInfo.sizeZmeters);
            const material = new THREE.MeshBasicMaterial({
                color: 0x00ffff,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.rotation.x = -Math.PI / 2;
            const matrix = new THREE.Matrix4();
            matrix.fromArray(imageInfo.transform);
            mesh.matrix.copy(matrix);
            mesh.matrixAutoUpdate = false;
            return mesh;
        }
        catch {
            return null;
        }
    }

    function updateImageMesh(mesh: THREE.Mesh, imageInfo: ImageTrackingInfo): void {
        try {
            const matrix = new THREE.Matrix4();
            matrix.fromArray(imageInfo.transform);
            const rotationMatrix = new THREE.Matrix4();
            rotationMatrix.makeRotationX(-Math.PI / 2);
            matrix.multiply(rotationMatrix);
            mesh.matrix.copy(matrix);
            mesh.matrixAutoUpdate = false;
        }
        catch {
            // ignore invalid mesh updates
        }
    }

    return {
        activate,
        deactivate,
        preloadTrackingImages,
        handleImageTrackingUpdate,
        handleImagesUpdate,
        handleTrackedImagesArrayUpdate,
        setImageTrackingButton
    };
}
