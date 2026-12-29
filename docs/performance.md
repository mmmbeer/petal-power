# PetalPower performance audit

## What changed

| Priority | Finding | Change |
| --- | --- | --- |
| High | Selection and rotation started full-quality renders with obsolete coordinates. Erasing could cancel a render on each frame. | Use a temporary canvas for edits. Flush the last input on release and render once. Keep freehand samples, undo boundaries and attachment transport. |
| High | A local edit regenerated procedural paint for every intersecting stroke. | Cache individual unfiltered marks by immutable stroke identity. Reapply lighting and tile effects in layer order. Replay quilling from its paths for final output because its gaps affect lower layers. |
| High | Startup painted and filtered 51 brush strokes synchronously to create 17 style swatches. | Build the controls first. A worker paints previews in the background with the selected style first. Browsers without worker canvas support paint the selected style and defer the rest until the picker opens. |
| High | Brush width changes synchronized shadows, style options and all style buttons. Transforms wrote every selection control. | Update the relevant range output and fill. Only update angle and radius for handle edits. Reuse existing layer rows. |
| Medium | Bounds, hit tests and handles built separate geometry. Dragging repeatedly grouped flowers, parsed outlines and read layout. | Share the outline by identity. Reuse SVG paths for group translation, read the paper rectangle once per gesture and invalidate it on layout. |
| Medium | Arrow repeats serialized and stored the drawing repeatedly. Layer drags scanned rows continuously while stationary. | Commit a nudge session on release or blur. Find the drop slot by binary search and only continue animation for scrolling. |

## Reproduce the comparison

Start with the 58-stroke example in Watercolor and wait for the initial render. Select the nine-part flower at artboard coordinates (1170, 1090). Move it 144 units right in 48 steps. Then set rotation from 41 through 88 degrees. Feed four events per animation frame and release after the twelfth frame. Repeat the input sequence on brush width. Count DOM mutations under the editor, guides, style options and mode buttons with a MutationObserver. Count new render jobs and calls to the full stroke renderer separately from cached composites.

| Work per 48 inputs | Before | After |
| --- | ---: | ---: |
| Drag DOM mutations | 705 | 12 |
| Rotation DOM mutations | 768 | 108 |
| Brush width mutations outside its own panel | 1,152 | 0 |
| Full-quality jobs started before release, per drag or rotation | 1 | 0 |
| Total jobs per drag or rotation through final display | 2 | 1 |
| Procedural stroke paints through final drag display | 69 | 9 |
| Procedural stroke paints through final rotation display | 55 | 9 |

These are counts from a scripted Chromium comparison. They depend on the drawing, input cadence and render completion timing. Host load varied during the runs, so use these counts to check redundant work. They do not predict frame rate on a specific device.

## Verification and limits

- Compare freshly rendered and replayed pigment and lighting buffers, both full and clipped. The overlapping nine-stroke test matched in all channels for watercolor, pencil and vector. Keep the cropped source rectangle identical for fresh and cached draws.
- Check that starting a gesture hides a visible daisy and cancels a pending reveal. Only work still pending after the gesture can show it again. The overlay remains outside the PNG and SVG export paths.
- The mark cache holds at most 192 marks and 6,291,456 pixels (24 MiB of RGBA data). Canvas overhead and the existing frame buffers are separate. Oversized and evicted marks use simplified previews. A completed render always uses full detail.
- Large style changes still require new paint and tile filtering. The renderer yields between strokes. A single complex stroke can exceed that time slice. Peak memory and frame rates on physical phones remain unmeasured.
- Run `npm test` for model, renderer, interaction and build checks. [Performance tests](../tests/performance.test.js) cover frame scheduling, cancellation, cache bounds and invalidation, shared geometry and progress timing.
