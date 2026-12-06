# Collection art directions

The floating controls at bottom left choose the tunnel independently of the header:

1. Original — original layout and colors.
2. New — campaign artwork.
3. Original / new palette — the original drawing functions and exact coordinates, with per-shoe palettes.
4. New / lines and blocks — campaign compositions plus all original corner rules and surface rectangles in collection colors.

The adjacent BRILLO button switches corridor materials between the original illuminated PBR response and flat, unlit artwork. It does not alter the product lighting, environment, texture maps, geometry or original GLB materials, and does not regenerate textures. The logo now switches only the two headers. All controls preserve camera position and product orientation.

Both share one Canvas, camera, navigation anchors, lights, product instances and frame driver. Switching replaces and disposes the four surface textures per section; it does not remount the GLB or reset product orientation. The CLOSED surface follows Figma frame 106:3073: locally served Antonio/DIN, original slat-rule and star assets, outlined IC26, date and wordmark, and the mouse/SCROLL TO EXPLORE cue. The cue supports wheel-down and click/tap to open; the existing OPEN/CLOSED switch and user-enabled sound still share the same launch state. The previous visible demo countdown is replaced by the cue as in the reference. The cursor reveal keeps the same finite CSS interpolation and does not wake WebGL.

## Campaign composition

`src/data/campaign.ts` holds the six palettes, main slogans, secondary messages and demo edition quantities. `src/utils/campaignTextures.ts` draws the artwork in world units on the existing 36m surfaces. Antonio and Bowlby One SC are served locally and loaded before canvas textures are generated. The tiny Figma star-pair exports included opaque background artifacts; these decorative exports are omitted pending a clean transparent asset. The main composition and decade motifs remain drawn on the real surfaces.

The primary compositions have a readable left-wall name, SOLD / LEFT quantities and proportional bars, a right-wall slogan, and the reference floor/ceiling palette. The original floor rectangle is retained at the same texture coordinates, using each edition’s accent color. Secondary compositions extend the decade's language further along the corridor. Geometry, navigation anchors and fog distances remain unchanged.

The new treatment now uses the original MeshStandardMaterial settings: roughness 0.88 on walls, 0.90 on the ceiling and 0.85 on the floor, low metalness, emissive map, the existing traveling lights and studio environment. This creates the same broad moving highlights, without extra lights, shadow maps or postprocessing. Lit colors naturally appear brighter than the flat Figma swatches.

## Stock integration

Demo defaults: `CAMPAIGN_EDITIONS` (`total`, `sold`). For runtime data:

```ts
import { updateCampaignStock } from './src/data/campaignStock';
updateCampaignStock('orbit-60', 100, 64);
```

Values are clamped to the edition capacity; LEFT is derived. Identical updates do nothing. A changed edition redraws and uploads only its existing left-wall texture, keeping its GPU allocation and leaving the other surfaces alone. No per-frame stock canvas work.

## Product assets and residency

The independent 3D ON/OFF control selects the available GLB or its original PNG fallback in the same InteractiveObject wrapper. ON uses the original ORBIT GLB, geometry, 4K textures and materials; OFF shows its supplied PNG. Other models retain their PNG until a modelUrl is configured. Only one asset is rendered per product; imported GLB resources remain in the existing shared loader cache for switching back. Five supplied transparent PNGs represent the remaining collection provisionally in BOTH directions. They share InteractiveObject (float, drag threshold, inertia and detail transition); they remain flat photographs, not reconstructed models.

`CollectionProducts` keeps only the current and adjacent areas' PNGs resident, following the physical camera. Texture ownership is explicit and eviction disposes GPU resources. The GLB remains mounted exactly once. Future real models can be wired through the same asset configuration/renderer.

The existing single 60 FPS frame driver, demand rendering, visibility suspension, inexpensive floor shadow, and zero-postprocessing setup remain intact. Visible floating products still animate continuously, so rendering can only sleep when visible motion has settled or is absent. No claim of measured CPU/GPU power reduction is made.

## Validation

Production build and existing render, drag/inertia, shadow, launch/navigation and sound tests. Visual review of six arrival compositions, original/campaign switching, shared photography and product detail. Original GLB SHA-256 remains `1b329bb5976ec92bfc5522b98ce4b6756c601581387fac08a10ba23c8f623094` (verify against the actual file when updating assets).

## Shared interaction markers

`InteractionMarker` provides the same white ring and navy hover action for products (VIEW DETAIL) and editorial posters (VIEW GALLERY). Markers are screen-facing DOM buttons anchored to the real object through Drei Html, using the existing R3F frame driver with no new RAF or per-frame React state. There is no raycast occlusion pass. Only the current area exposes its active markers; they hide during a product drag, detail, photo gallery, or closed shutter. Keyboard focus reveals the action and native activation opens it. Marker clicks use the shared six-pixel displacement threshold to avoid accidental activation after a drag. Existing object drag/inertia and click actions remain in place.
