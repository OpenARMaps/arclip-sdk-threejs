import * as THREE from 'three';
import { registerARClipBridge, type ARLibApi, type ARLibNativeBridge } from '@web-ar-studio/ar-clip-three';
import { createGPSController, type GPSController } from './modes/gps';
import { createImageTrackingController, type ImageTrackingController } from './modes/imageTracking';
import { createSurfaceTrackingController, type SurfaceTrackingController } from './modes/surfaceTracking';
import { createVPSController, type VPSController } from './modes/vps';
type Mode = 'surface' | 'image' | 'vps' | 'gps';
declare global {
    interface Window {
        ARLibNative?: ARLibNativeBridge;
        cameraPoseArray: Float32Array;
        planesPoseArray: Float32Array;
        myGameInstance: {
            SendMessage(target: string, method: string, data?: string): void;
        };
        activateMode?(mode: Mode): void;
        deactivateMode?(): void;
        setRotationVariant?(variant: number): void;
    }
}
const ARLibNative: ARLibNativeBridge = window.ARLibNative ?? createFallbackNative();
const ARLib: ARLibApi = registerARClipBridge({ target: window, arLibNative: ARLibNative });
window.cameraPoseArray = window.cameraPoseArray ?? new Float32Array(0);
window.planesPoseArray = window.planesPoseArray ?? new Float32Array(0);
function createFallbackNative(): ARLibNativeBridge {
    const methodCache = new Map<string | number | symbol, (...args: unknown[]) => void>();
    return new Proxy({}, {
        get(_target, prop) {
            if (typeof prop === 'symbol') {
                return undefined;
            }
            if (!methodCache.has(prop)) {
                methodCache.set(prop, (...args: unknown[]) => {
                });
            }
            return methodCache.get(prop);
        }
    }) as ARLibNativeBridge;
}
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let cube: THREE.Mesh<THREE.BoxGeometry, THREE.MeshPhongMaterial>;
let rotationVariant = 1;
let currentMode: Mode | null = null;
let modeInterface: HTMLElement | null = null;
let activeModeHeader: HTMLElement | null = null;
let modeTitle: HTMLElement | null = null;
const getScene = () => scene;
const gpsController: GPSController = createGPSController({ arLib: ARLib });
const imageTrackingController: ImageTrackingController = createImageTrackingController({ arLib: ARLib, getScene });
const surfaceTrackingController: SurfaceTrackingController = createSurfaceTrackingController({ arLib: ARLib, getScene });
const vpsController: VPSController = createVPSController({ arLib: ARLib });
function activateMode(mode: Mode) {
    currentMode = mode;
    if (!modeInterface || !activeModeHeader || !modeTitle) {
        return;
    }
    modeInterface.classList.add('hidden');
    activeModeHeader.style.display = 'block';
    const modeNames = {
        'surface': 'Surface Tracking',
        'image': 'Image Tracking',
        'vps': 'VPS',
        'gps': 'GPS'
    };
    modeTitle.textContent = modeNames[mode];
    switch (mode) {
        case 'surface':
            surfaceTrackingController.activate();
            break;
        case 'image':
            imageTrackingController.activate();
            break;
        case 'vps':
            vpsController.activate();
            break;
        case 'gps':
            gpsController.activate();
            break;
    }
}
function deactivateMode() {
    if (!modeInterface || !activeModeHeader) {
        return;
    }
    switch (currentMode) {
        case 'surface':
            surfaceTrackingController.deactivate();
            break;
        case 'image':
            imageTrackingController.deactivate();
            break;
        case 'vps':
            vpsController.deactivate();
            break;
        case 'gps':
            gpsController.deactivate();
            break;
    }
    activeModeHeader.style.display = 'none';
    modeInterface.classList.remove('hidden');
    currentMode = null;
}
window.activateMode = activateMode;
window.deactivateMode = deactivateMode;
function setRotationVariant(variant: number) {
    rotationVariant = variant;
}
window.setRotationVariant = setRotationVariant;
window.myGameInstance = {
    SendMessage: function (target, method, data) {
        switch (method) {
            case "OnInitialized":
                handleInitialized(data);
                break;
            case "OnDetachMemoryRequest":
                handleDetachMemoryRequest();
                break;
            case "OnCameraRenderRequest":
                handleCameraRenderRequest();
                break;
            case "OnCameraPoseUpdate":
                handleCameraPoseUpdate(data);
                break;
            case "OnPlanesUpdate":
                surfaceTrackingController.handlePlanesUpdate(data);
                break;
            case "OnImagesUpdate":
                imageTrackingController.handleImagesUpdate(data);
                break;
            case "OnSurfaceTrackingUpdate":
                surfaceTrackingController.handleSurfaceTrackingUpdate(data);
                break;
            case "OnSurfaceTrackingUpdateTrigger":
                surfaceTrackingController.handleSurfaceTrackingUpdateTrigger();
                break;
            case "OnImageTrackingUpdate":
                imageTrackingController.handleImageTrackingUpdate(data);
                break;
            case "OnTrackedImagesArrayUpdate":
                imageTrackingController.handleTrackedImagesArrayUpdate(data);
                break;
            case "OnVPSReady":
                vpsController.handleVPSReady(data);
                break;
            case "OnVPSLocalized":
                vpsController.handleVPSLocalized(data);
                break;
            case "OnVPSError":
                vpsController.handleVPSError(data);
                break;
            case "OnUpdateSessionId":
                vpsController.handleVPSSessionIdUpdated(data);
                break;
            case "OnUpdateLocation":
                gpsController.handleLocationUpdate(data);
                break;
            case "OnUpdateHeading":
                gpsController.handleHeadingUpdate(data);
                break;
            default:
        }
    }
};
function handleInitialized(data) {
    setTimeout(() => {
        ARLib.camera.EnableCamera();
        ARLib.EnableAR();
        imageTrackingController.preloadTrackingImages();
    }, 1000);
}
function handleDetachMemoryRequest() {
    window.cameraPoseArray = new Float32Array(48);
    window.planesPoseArray = new Float32Array(10000);
}
function handleCameraRenderRequest() {
    if (window.cameraPoseArray && window.cameraPoseArray.length === 48) {
        camera.matrixWorldNeedsUpdate = false;
        camera.matrixAutoUpdate = false;
        const viewMatrix = new THREE.Matrix4().fromArray(window.cameraPoseArray.slice(16, 32));
        const projectionMatrix = new THREE.Matrix4().fromArray(window.cameraPoseArray.slice(32, 48));
        camera.matrixWorldInverse.copy(viewMatrix);
        camera.matrixWorld.copy(camera.matrixWorldInverse).invert();
        camera.projectionMatrix.copy(projectionMatrix);
        renderFrame();
    }
}
function handleCameraPoseUpdate(data) {
    if (data && data.position) {
    }
}
function init() {
    modeInterface = document.getElementById('modeInterface');
    activeModeHeader = document.getElementById('activeModeHeader');
    modeTitle = document.getElementById('modeTitle');
    const imageTrackingButton = document.getElementById('imageTrackingButton') as HTMLButtonElement | null;
    imageTrackingController.setImageTrackingButton(imageTrackingButton);
    scene = new THREE.Scene();
    scene.background = null;
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);
    camera.matrixAutoUpdate = false;
    camera.matrixWorldAutoUpdate = false;
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.background = 'transparent';
    document.getElementById('container').appendChild(renderer.domElement);
    const geometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const material = new THREE.MeshPhongMaterial({
        color: 0x00ff00,
        shininess: 100
    });
    cube = new THREE.Mesh(geometry, material);
    scene.add(cube);
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
    gpsController.createInfoDisplay();
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', function () {
        setTimeout(onWindowResize, 100);
    });
    renderFrame();
    handleDetachMemoryRequest();
    ARLib.Initialize();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderFrame();
}
function renderFrame() {
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
}
document.addEventListener('DOMContentLoaded', function () {
});
window.addEventListener('load', function () {
    init();
});
