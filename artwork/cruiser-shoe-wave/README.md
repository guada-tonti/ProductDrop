# Cruiser 50 shoe stripe refinement

Only the red side decoration on both shoes is changed, in all eight existing 256 × 256 cells. The 1024 × 512 sheet layout, alpha, silhouettes, poses, animation definitions and timing remain unchanged. Portrait and celebration reuse the same localized cell edits. Original WebP files are preserved in `original/`.

`edit-report.json` records the sixteen bounded patches. Decoded final WebPs were compared with the originals: zero changed pixels outside these patches, identical dimensions and identical alpha, including fully transparent pixels. WebP uses lossless + exact mode.

Built-in imagegen was used for a design study, with the current sheet as edit target and the Cruiser product photo as reference. The complete generated sheet was not substituted because it did not preserve unrelated pixels exactly. The final patch refinement is reproducible via `scripts/arcade/refine-cruiser-shoes.mjs`.

Prompt: Change only the red side decoration on the mint/cream shoes in all eight frames to a constant-width, gently undulating red wave following Cruiser 50. Remove the pointed swoosh/checkmark. Preserve all other pixels, canvas size, cell layout, poses, palette, outlines, shading and transparency. Do not redesign or add anything.
