# AR Clip SDK — Three.js

TypeScript SDK for building WebAR experiences with Three.js that run inside **AR Clip** — an instant AR launcher via App Clip or QR code, no app install required.

The SDK bridges your Three.js scene to native ARKit on device: tracking, VPS localization, and GPS are handled natively while your scene renders in a secure WebView.

## How it works

```
QR scan / App Clip link
        ↓
AR Clip (native iOS)
  ├── ARKit       → camera, planes, tracking
  ├── VPS Engine  → 5 cm localization
  └── WebView     → your Three.js scene
            ↑
    @openarmaps/ar-clip-three
    bridges native ↔ web
```

## Features

- **Zero install** — launch via QR or App Clip link
- **Native ARKit** — camera feed, surface tracking, VPS, GPS, compass
- **Three.js-native** — pose data maps directly to Three.js `Object3D` transforms
- **Dev stub** — `window.ARLibNative` is auto-stubbed when no native host is present so you can iterate in a browser

## Requirements

- Node.js 18+
- Three.js r150+

## Installation

```bash
npm install @openarmaps/ar-clip-three
```

## Quick Start

```typescript
import * as THREE from 'three'
import { ARClipBridge } from '@openarmaps/ar-clip-three'

const scene    = new THREE.Scene()
const camera   = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000)
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
renderer.setSize(innerWidth, innerHeight)
renderer.setClearColor(0x000000, 0)   // transparent — native camera shows through
document.body.appendChild(renderer.domElement)

const bridge = new ARClipBridge()

bridge.on('initialized', () => {
  bridge.enableCamera()
  bridge.enableAR()

  // Start VPS — auto-search, no location ID needed
  bridge.setupVPS({
    serverUrl:    'https://api.openarmaps.org/api/v1',
    locationsIds: []   // empty = auto-search
  })
  bridge.startVPS()
})

bridge.on('vpsPosition', (pose) => {
  // pose.position and pose.quaternion — place your AR anchors here
})

bridge.initialize()

function animate() {
  requestAnimationFrame(animate)
  renderer.render(scene, camera)
}
animate()
```

## Build

```bash
npm run build          # one-off TypeScript compilation → dist/app.js
npm run build:watch    # watch mode for development
```

## Deploy to AR Clip

1. Zip the build (`index.html` at archive root)
2. Upload to AR Clip CDN uploader
3. Scan the generated QR code with [AR Clip](https://apps.apple.com/app/ar-clip/id6742754238)

> Add `?engine=three` to your AR Clip link for Three.js projects.

## Local Development

```bash
npx http-server .
```

When no native host is present, `window.ARLibNative` is automatically stubbed — all bridge calls are logged to the console so you can iterate on your scene in any browser.

## API Reference

### ARClipBridge

```typescript
bridge.initialize()
bridge.enableCamera()
bridge.enableAR()

// VPS
bridge.setupVPS({ serverUrl: string, locationsIds: string[] })
bridge.startVPS()
bridge.stopVPS()

// Surface tracking
bridge.enableSurfaceTracking('horizontal' | 'vertical' | 'both')

// Events
bridge.on('initialized',    () => void)
bridge.on('vpsReady',       () => void)
bridge.on('vpsPosition',    (pose: VPSPose) => void)
bridge.on('vpsError',       (msg: string)   => void)
bridge.on('planesUpdated',  (planes: Plane[]) => void)
bridge.on('locationUpdate', (loc: GPSLocation) => void)
```

### VPSPose

```typescript
interface VPSPose {
  position:   { x: number; y: number; z: number }
  quaternion: { x: number; y: number; z: number; w: number }
  locationId: string
  confidence: number
}
```

## Project Layout

```
src/
  app.ts        — your scene entry point
dist/
  app.js        — compiled bundle (do not edit)
index.html      — WebView wrapper
```

## Contributing

See [CONTRIBUTING.md](https://github.com/OpenARMaps/openarmaps/blob/main/CONTRIBUTING.md).

## License

[MIT License](LICENSE)
