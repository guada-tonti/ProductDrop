# ORBIT RUN — character exploration v1

Generated with the built-in image_gen tool from the user's lunar runner reference. Full generation prompt: PROMPT.txt.

- character-v1.png: unmodified transparent RGBA master, 1254 × 1254 px, 16 poses; 1,697,878 bytes.
- character-v1.json: explicit source rectangles and per-frame ground pivots. The generated image is not evenly divisible by four, so use the supplied rectangles rather than assuming fixed integer cells.
- sprite-preview.html: independent local preview of run, idle, jump, recoil and celebration; timers stop when hidden. Not connected to the tunnel.

Frame indices: 0–7 run, 8–9 idle, 10 takeoff, 11 airborne, 12 descent, 13 landing, 14 recoil, 15 celebration. Run at 10 frames/sec initially. Game physics controls the actual jump height, independent of pose changes.

This is a first visual exploration, not a polished production animation. Generated poses vary slightly in proportions and stride; review the run loop before final integration. Ground pivots align each frame to reduce position jitter. The original reference background, collectibles and obstacles are not included in this character asset.

## Run v2

run-v2.png and run-v2.json replace only the running sequence in the preview; the v1 poses are preserved for comparison and other actions. Generated with built-in image_gen using character-v1.png as identity reference. Exact prompt: PROMPT-run-v2.txt.

Eight poses: contact, down, push, flight, opposite contact, opposite down, opposite push, opposite flight. Default 12 fps; preview includes 8/12/16 fps, pause, frame stepping and v1 comparison.

All v2 frames use the same normalized root (x=.5, ground y=.945), not a per-frame foot-bound anchor. This preserves flight height. The sheet is 1774×887, so use the explicit integer rectangles from JSON. Generated limb motion should still be reviewed artistically before production; the preview is an iteration tool, not an implemented minigame.
