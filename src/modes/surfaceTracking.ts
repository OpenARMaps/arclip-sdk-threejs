import * as THREE from 'three';
import type { ARLibApi } from '@web-ar-studio/ar-clip-three';

type PlaneType = 'horizontal' | 'vertical' | undefined;

type PlaneData = {
    transformMatrix: Float32Array;
    type: PlaneType;
    vertices: Float32Array;
};

export interface SurfaceTrackingController {
    activate(): void;
    deactivate(): void;
    handleSurfaceTrackingUpdateTrigger(): void;
    handlePlanesUpdate(data?: string | null): void;
    handleSurfaceTrackingUpdate(data?: string | null): void;
}

export function createSurfaceTrackingController({
    arLib,
    getScene
}: {
    arLib: ARLibApi | null;
    getScene: () => THREE.Scene | undefined;
}): SurfaceTrackingController {
    let planeTrackingEnabled = false;
    const planes = new Map<string, THREE.Object3D>();
    let planeCounter = 0;

    function activate(): void {
        planeTrackingEnabled = true;
        arLib?.tracking?.EnableSurfaceTracking("both");
    }

    function deactivate(): void {
        planeTrackingEnabled = false;
        arLib?.tracking?.DisableTracking();
        const scene = getScene();
        if (!scene) {
            planes.clear();
            return;
        }
        planes.forEach(planeMesh => {
            scene.remove(planeMesh);
        });
        planes.clear();
    }

    function handleSurfaceTrackingUpdateTrigger(): void {
        if (!planeTrackingEnabled) {
            return;
        }
        const scene = getScene();
        if (!scene) {
            return;
        }
        const planesPoseArray = window.planesPoseArray;
        if (!planesPoseArray || planesPoseArray.length === 0) {
            return;
        }
        const planesData = loadPlanesFromSharedBuffer(planesPoseArray);
        updatePlanes(scene, planesData);
    }

    function handlePlanesUpdate(_data?: string | null): void {
        // reserved for future use
    }

    function handleSurfaceTrackingUpdate(_data?: string | null): void {
        // reserved for future use
    }

    function loadPlanesFromSharedBuffer(buffer: Float32Array): PlaneData[] {
        const planesData: PlaneData[] = [];
        let offset = 0;
        const planeCount = Math.floor(buffer[offset++] ?? 0);
        for (let i = 0; i < planeCount; i++) {
            if (offset + 16 > buffer.length) {
                break;
            }
            const transformMatrix = new Float32Array(16);
            for (let j = 0; j < 16; j++) {
                transformMatrix[j] = buffer[offset + j];
            }
            offset += 16;
            const typeInt = Math.floor(buffer[offset++] ?? -1);
            let type: PlaneType;
            if (typeInt === 1) {
                type = "vertical";
            }
            else if (typeInt === 0) {
                type = "horizontal";
            }
            else {
                type = undefined;
            }
            const vertexCount = Math.floor(buffer[offset++] ?? 0);
            const vertexFloats = vertexCount * 2;
            if (offset + vertexFloats > buffer.length) {
                break;
            }
            const vertices = new Float32Array(vertexFloats);
            for (let j = 0; j < vertexFloats; j++) {
                vertices[j] = buffer[offset + j];
            }
            offset += vertexFloats;
            planesData.push({
                transformMatrix,
                type,
                vertices
            });
        }
        return planesData;
    }

    function updatePlanes(scene: THREE.Scene, planesData: PlaneData[]): void {
        planes.forEach(planeMesh => {
            scene.remove(planeMesh);
        });
        planes.clear();
        planesData.forEach(planeData => {
            const planeMesh = createPlaneMesh(planeData);
            if (planeMesh) {
                const planeId = `plane_${planeCounter++}`;
                planes.set(planeId, planeMesh);
                scene.add(planeMesh);
            }
        });
    }

    function createPlaneMesh(planeData: PlaneData): THREE.Object3D | null {
        try {
            const { transformMatrix, type, vertices } = planeData;
            if (!vertices || vertices.length < 6) {
                return null;
            }
            const planeGroup = new THREE.Group();
            planeGroup.name = "Plane";
            const matrix = new THREE.Matrix4();
            matrix.fromArray(transformMatrix);
            planeGroup.matrix.copy(matrix);
            planeGroup.matrixAutoUpdate = false;
            const vertexCount = vertices.length / 2;
            const positions: number[] = [];
            for (let i = 0; i < vertexCount; i++) {
                const x = vertices[i * 2];
                const z = vertices[i * 2 + 1];
                positions.push(x, 0, z);
            }
            if (positions.length >= 3) {
                positions.push(positions[0], positions[1], positions[2]);
            }
            const lineGeometry = new THREE.BufferGeometry();
            lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            const lineMaterial = new THREE.LineBasicMaterial({
                color: type === 'horizontal' ? 0x00ff00 : 0xff0000,
                linewidth: 3,
                transparent: true,
                opacity: 1.0
            });
            const line = new THREE.Line(lineGeometry, lineMaterial);
            line.name = "PlaneContour";
            planeGroup.add(line);
            if (positions.length >= 9) {
                const fillGeometry = new THREE.BufferGeometry();
                const fillPositions: number[] = [];
                const fillIndices: number[] = [];
                for (let i = 0; i < vertexCount; i++) {
                    const x = vertices[i * 2];
                    const z = vertices[i * 2 + 1];
                    fillPositions.push(x, 0, z);
                }
                for (let i = 1; i < vertexCount - 1; i++) {
                    fillIndices.push(0, i, i + 1);
                }
                fillGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fillPositions, 3));
                fillGeometry.setIndex(fillIndices);
                fillGeometry.computeVertexNormals();
                const fillMaterial = new THREE.MeshPhongMaterial({
                    color: type === 'horizontal' ? 0x00ff00 : 0xff0000,
                    transparent: true,
                    opacity: 0.3,
                    side: THREE.DoubleSide
                });
                const fillMesh = new THREE.Mesh(fillGeometry, fillMaterial);
                fillMesh.name = "PlaneFill";
                planeGroup.add(fillMesh);
            }
            return planeGroup;
        }
        catch {
            return null;
        }
    }

    return {
        activate,
        deactivate,
        handleSurfaceTrackingUpdateTrigger,
        handlePlanesUpdate,
        handleSurfaceTrackingUpdate
    };
}
