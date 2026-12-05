# IC26 DROP launch states

The site starts CLOSED. The header switch raises a front barrier to OPEN, then unlocks navigation after its transform transition finishes (with a guarded fallback and reduced-motion support). Closing also cancels inspection and navigation; reopening starts at the tunnel entrance.

Edit `src/data/launch.ts` to change collection/product labels, inventory placeholders, launch date (ISO timestamp including timezone), and shutter duration. The current stock is presentation data, not live inventory. Keep the CSS shutter duration aligned if changing its configured duration.

With no launch date configured, the demo countdown starts at 3 days, 2 hours, 24 minutes and 30 seconds on each page load. It pauses in OPEN and resumes in CLOSED. Configure launchAt to use a real date instead. Its optional timer stays in the DOM UI, without waking WebGL. The waitlist validates an email locally but neither stores nor sends it; a real service must be connected before launch.

CLOSED uses a frosted aperture over the existing single sneaker instance. Ambient product movement and scene interaction wake events are suspended there; the demand renderer rests after transitions settle. OPEN keeps the existing float, drag inertia, inspection, soft oval shadow, renderer pixel ratio and original assets. There is no additional canvas, product clone, shadow map, or render loop. The existing individual performance switches remain available with `?performance=1`.

Validation: production build; render-driver, drag-rotation, oval-shadow and launch configuration tests; desktop/mobile preview, opening navigation gate, product card and inspection, closing, and local waitlist feedback. No hardware CPU/GPU or energy measurement is claimed by these checks.
