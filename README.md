# AR Clip SDK — Three.js

TypeScript demo and integration kit for building WebAR experiences with **Three.js** that run inside **AR Clip** — an instant AR launcher via App Clip or QR code, no app installation required.

The `@web-ar-studio/ar-clip-three` bridge connects your Three.js scene to native ARKit performance: camera feed, surface tracking, image tracking, VPS localization, and GPS are handled natively while your WebGL scene renders in a secure WebView.

## How it works

```
QR scan / App Clip link
        ↓
AR Clip (native iOS)
  ├── ARKit       → camera, planes, image tracking
  ├── VPS Engine  → 5 cm localization
  └── WebView     → your Three.js scene
            ↑
  @web-ar-studio/ar-clip-three
  bridges native ↔ web
```

Great for:
- Geospatial AR and outdoor installations
- Guided AR tours and educational overlays
- Marketing activations and branded experiences

## Features

- **Zero install** — launch via QR or App Clip link
- **Full ARKit access** — camera, surface tracking, image tracking, VPS, GPS, compass
- **Four tracking modes** — VPS, surface tracking, image tracking, GPS
- **Dev stub** — `window.ARLibNative` is auto-stubbed when no native host is present so you can iterate in a browser
- **Three.js–native** — pose data maps directly to `THREE.Matrix4` / `THREE.Object3D` transforms

## Requirements

- Node.js 18+
- Three.js r150+

## Installation

```bash
npm install
```

## Project Layout

```
src/
  app.ts                  — entry point: Three.js scene, mode switching, UI
  modes/
    vps.ts                — VPS localization mode
    surfaceTracking.ts    — plane detection mode
    imageTracking.ts      — image tracking mode
    gps.ts                — GPS/location mode
dist/
  app.js                  — compiled bundle (do not edit)
index.html                — WebView wrapper
```

## Build

```bash
npm run build          # one-off build → dist/app.js
npm run build:watch    # watch mode for development
```

## Local Development

```bash
npx http-server .
```

When no native host is present, `window.ARLibNative` is auto-stubbed via a Proxy — all bridge calls are no-ops so you can iterate on your scene in any browser without errors.

## Tracking Modes

### VPS — Visual Positioning System

5 cm accuracy localization via the OpenARMaps network. Auto-search finds the matching location automatically — no location ID required.

```ts
// src/modes/vps.ts
const vpsSettings = {
    serverUrl:    'https://was-vps.web-ar.xyz/vps/api/v3',
    locationsIds: [],   // empty = auto-search entire network
    type:         'mobile',
    gps:          false,
    maxFailsCount: 5
}

arLib?.vps?.SetupVPS(JSON.stringify(vpsSettings))
arLib?.vps?.StartVPS()   // call after VPSReady callback
arLib?.vps?.StopVPS()
```

VPS callbacks from native → Unity → WebView:

| Callback | When |
|---|---|
| `OnVPSReady` | VPS subsystem initialized, safe to call `StartVPS()` |
| `OnVPSLocalized` | Localization success — payload contains `localisation.vpsPosition` |
| `OnVPSError` | Localization error |
| `OnVPSSessionIdUpdated` | Session ID changed |

### Surface Tracking

Detects horizontal/vertical planes via ARKit.

```ts
// src/modes/surfaceTracking.ts
arLib?.tracking?.EnableSurfaceTracking('horizontal')  // 'vertical' | 'both'
arLib?.tracking?.DisableTracking()
```

Plane updates arrive as `SurfaceTrackingUpdated` with a `PlaneInfo[]` payload containing position, rotation, extent, and alignment of each detected plane.

### Image Tracking

Tracks physical images via ARKit. Register images before enabling tracking; wait for `TrackedImagesArrayUpdate` to confirm they are loaded.

```ts
// src/modes/imageTracking.ts
arLib?.tracking?.AddTrackingImage(JSON.stringify({
    name:          'MyImage',
    url:           'https://example.com/target.jpg',
    physicalWidth: 0.1   // meters
}))

// Wait for TrackedImagesArrayUpdate callback, then:
arLib?.tracking?.EnableImageTracking()
arLib?.tracking?.DisableTracking()
```

Tracking updates arrive as `ImageTrackingUpdated` with an array of `ImageTrackingInfo`:

```ts
type ImageTrackingInfo = {
    name:          string
    trackingState: 'Update' | 'Remove'
    transform:     number[]   // 16-element column-major matrix
    sizeXmeters:   number
    sizeZmeters:   number
}
```

### GPS

```ts
// src/modes/gps.ts
arLib?.location?.GetCurrentPosition()   // one-off
arLib?.location?.WatchPosition()        // continuous
arLib?.location?.ClearWatch()

arLib?.location?.StartHeadingUpdates()
arLib?.location?.StopHeadingUpdates()
```

## Shared Memory Buffers

The native side populates these `Float32Array` buffers on `window`:

| Buffer | Size | Contents |
|---|---|---|
| `window.cameraPoseArray` | 16 floats | Camera transform matrix (column-major) |
| `window.planesPoseArray` | variable | Packed plane pose data |

The stub initializes both to empty `Float32Array(0)` so code that reads them won't throw in the browser.

## Deploy to AR Clip

1. Build: `npm run build`
2. Zip the project — `index.html` must be at the archive root
3. Upload to AR Clip CDN uploader
4. Scan the generated QR code with [AR Clip](https://apps.apple.com/app/ar-clip/id6742754238)

> Add `?engine=three` to your AR Clip link for Three.js projects.

## Working with `ARLibNative`

- `window.ARLibNative` is injected by the native host (AR Clip WebView)
- Without a native host, a Proxy stub is created automatically — all method calls are silent no-ops
- `window.myGameInstance.SendMessage(target, method, data)` is used for callbacks back into Unity when AR Clip is the host

## Get an API Key

1. Sign up at [space.web-ar.studio](https://space.web-ar.studio)
2. Create a project → copy your `oam_live_...` key
3. Free tier: 1,000 localizations/month, unlimited public maps

## Contributing

See [CONTRIBUTING.md](https://github.com/OpenARMaps/openarmaps/blob/main/CONTRIBUTING.md).

## License

[MIT License](LICENSE)
