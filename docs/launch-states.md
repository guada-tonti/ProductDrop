# IC26 DROP launch states

The site starts CLOSED. The header switch raises a front barrier to OPEN, then unlocks navigation after its transform transition finishes (with a guarded fallback and reduced-motion support). Closing also cancels inspection and navigation; reopening starts at the tunnel entrance.

Edit `src/data/launch.ts` to change collection/product labels, inventory placeholders, launch date (ISO timestamp including timezone), and shutter duration. The current stock is presentation data, not live inventory. Keep the CSS shutter duration aligned if changing its configured duration.

With no launch date configured, the demo countdown starts at 3 days, 2 hours, 24 minutes and 30 seconds on each page load. It pauses in OPEN and resumes in CLOSED. Configure launchAt to use a real date instead. Its optional timer stays in the DOM UI, without waking WebGL. The current CLOSED layout follows the supplied Figma reference: date label, outlined IC26, Kampus logo and a compact countdown. The previous waitlist UI is no longer displayed. The date label is presentation copy; the countdown remains a demo unless launchAt is configured.

CLOSED uses an opaque CSS shutter; the existing single sneaker instance stays behind it. Ambient product movement and scene interaction wake events are suspended there; the demand renderer rests after transitions settle. OPEN keeps the existing float, drag inertia, inspection, soft oval shadow, renderer pixel ratio and original assets. There is no additional canvas, product clone, shadow map, or render loop. The existing individual performance switches remain available with `?performance=1`.

Validation: production build; render-driver, drag-rotation, oval-shadow and launch configuration tests; desktop/mobile preview, opening navigation gate, product card and inspection, closing, and local waitlist feedback. No hardware CPU/GPU or energy measurement is claimed by these checks.

CLOSED supports a mouse/pen cursor reveal: a feathered CSS mask cuts through the shutter to the resting scene and a matching mask fills a decorative copy of IC26. Pointer coordinates update CSS properties directly, without React state, a RAF loop, or WebGL wake calls. Touch input keeps the static design. Pointer leave, blur, tab hiding, resize and launch transitions clear the effect.

Cursor movement uses registered CSS coordinate properties with a finite 1.15 second ease-out transition. Both masks inherit the same interpolated coordinates, providing a soft trailing motion without a JavaScript animation loop or waking WebGL. Reduced-motion mode removes interpolation.

The reveal rests at an 80–100px radius. Movement expands it by up to 35px based on cursor lag; a single resettable timer starts a 1200ms contraction after pointer input stops. Cleanup cancels this timer; no continuous polling or rendering loop is used.

Radius expansion eases over 650ms; the smaller maximum radius keeps the moving reveal close to its resting size.

The physical tunnel now contains six contiguous 36-unit collection areas. COLLECTION_NAV defines their boundaries and camera entry positions; scene geometry and navigation derive from those values. Each area has a baked graphic motif and palette. The sole original GLB belongs to the second area, ORBIT 60, seven units after its area entrance, with interaction restricted to that area. The remaining five areas have no placeholder GLB instances. CLOSED keeps its original sneaker framing by deriving its camera pose from ORBIT.

Each model navigation now lands exactly at its area entrance. The camera snaps its final negligible damping remainder so boundary detection settles correctly. ORBIT 60 sits seven units into the second area, maintaining its presentation distance while moving closer to the entrance.

Area length increased from 24 to 36 units to reduce the visible depth of the following area. Fog remains unchanged at near 28 / far 72; model offset from its entrance, texture sizes, mesh count and lights remain unchanged.

The lower-right progress counter is replaced with a persistent sound toggle visible in both launch states. Audio defaults off on every page load. Enabling preloads two original 1.2-second mechanical shutter WAV effects (mono 22.05kHz, about 53KB each). Opening/closing plays the matching clip; reversal, mute and hidden tabs stop existing playback. Audio never drives rendering.

Clicking the header logo in OPEN toggles between the original floating header and the full-width Figma ribbon. The ribbon uses the design background #262A33, 12px IBM Plex Mono labels, native-size SVG ruler ticks, and a 6px #A93C3C progress fill driven by the measured model ruler anchors. The original outlined logo SVG matches the Figma wordmark; no DIN font substitution is required. The six current model destinations are preserved. On mobile the navigation moves to a horizontally scrollable second row, isolated from tunnel touch navigation. The layout toggle does not alter camera, audio, GLB resources or render scheduling.

Navigation clicks select the requested model immediately and retain that selection during camera travel. Manual navigation cancels this pending selection and follows the current area. The ribbon progress position is interpolated between exact area-entry anchors and measured major-tick centers, including responsive layout and horizontal menu scrolling. At an area entrance its endpoint equals that model tick exactly. The existing bounded render driver is unchanged.

Inspection keeps the angular product size captured at entry, compensating scale for view depth throughout the approach. Hover no longer enlarges the model. The full-screen camera-aligned veil uses viewport-derived dimensions and is composited after the corridor but before the selected GLB; node draw ordering changes without editing original materials or adding a render pass. The yellow year badge is now an accessible close button.

The informational ORBIT 60 launch card (including stock and the explore CTA) is removed from the tunnel. Click the actual sneaker to access its detailed inspection card.
