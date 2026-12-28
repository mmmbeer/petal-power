# Petal Power code map

[Overview](../README.md) · [Painting guide](guide.md) · [Tests](../tests/)

Start at [index.html](../src/index.html) for the controls and [main.js](../src/main.js) for startup. The browser loads native ES modules. Imports for document commands, sliders, selection actions, downloads, and keyboard controls register their handlers. Startup restores the drawing, builds the pickers, lays out the paper, and starts the painting and study previews.

## Trace a stroke

1. [pointer.js](../src/editor/pointer.js) captures the pointer and routes a gesture to painting, selection, erasing, or panning. [stroke.js](../src/editor/stroke.js) records the brush parameters and seed, samples the path, and commits one part.
2. [draft.js](../src/editor/draft.js) fits the gesture with [bloom.js](../src/guides/bloom.js) or [tulip.js](../src/guides/tulip.js). It masks the draft behind foreground parts. [layers.js](../src/model/layers.js) determines the insertion index.
3. [render.js](../src/editor/render.js) schedules work and tracks the last complete frame. [bounds.js](../src/editor/bounds.js) computes which region needs repainting. [render/stroke.js](../src/render/stroke.js) paints one stroke with the chosen medium.
4. [shape.js](../src/geometry/shape.js) routes the fitted [axis](../src/geometry/axis.js) through [blade](../src/geometry/blade.js), [petal](../src/geometry/petal.js), or [stem](../src/geometry/stem.js) geometry. Centers use [their own bounds](../src/geometry/center.js) and [form dispatch](../src/render/centers/index.js).
5. [tile-pool.js](../src/editor/tile-pool.js) sends padded regions to the [finish worker](../src/workers/finish.js) or processes them locally. [finish.js](../src/media/finish.js) selects the medium. The editor discards stale results when another job replaces the drawing.

## Find the change

| Task | Start here | What to preserve |
| --- | --- | --- |
| Add or tune a flower | [Species](../src/catalog/species.js), [forms](../src/catalog/forms.js), [plans](../src/catalog/plans.js) | Stable numeric IDs and matching names across tables |
| Change pigment patterns | [Pigment](../src/render/pigment.js), [surface](../src/render/surface.js), [petal detail](../src/render/petal-detail.js) | Use the stroke seed and local surface coordinates |
| Add a center | [Dispatch](../src/render/centers/index.js), [brushes](../src/render/centers/brushes.js), [disks](../src/render/centers/disks.js), [stamens](../src/render/centers/stamens.js), [folds](../src/render/centers/folds.js) | Keep marks inside the selection and repaint bounds |
| Adjust illustration settings | [Controls](../src/ui/style-options.js), [options](../src/media/options.js) | Save settings by medium and invalidate cached frames on change |
| Fit the tool vine | [Layout](../src/ui/vine-layout.js), [animation](../src/ui/tool-vine.js) | Measure the button and attach the twig to its selection leaf |
| Change watercolor | [Load](../src/wash/load.js), [settle](../src/wash/settle.js), [dry](../src/wash/dry.js), [paper effects](../src/media/watercolor.js) | Stroke drying precedes whole-image filtering |
| Tune Red Rose | [Folds](../src/catalog/rose.js), [geometry](../src/geometry/rose.js), [paint](../src/render/rose.js) | Keep both margins attached to the same base and tip |
| Tune print, dry media, glass or spray | [Stroke techniques](../src/render/techniques.js), [print](../src/media/print.js), [spray](../src/media/spray.js) | Keep tile noise in paper coordinates |
| Tune pencil or oil | [Pencil](../src/media/pencil.js), [oil](../src/media/oil.js), [fields](../src/media/fields.js) | Update filter padding in finish.js if sample reach changes |
| Edit paths | [Picking](../src/editor/picking.js), [handles](../src/editor/handles.js), [dragging](../src/editor/transform.js), [transform math](../src/model/transform.js) | Compute each change from the original gesture |
| Change selection or layer order | [Commands](../src/editor/commands.js), [list](../src/ui/layer-list.js), [drag](../src/ui/layer-drag.js), [order](../src/editor/order.js) | Rows run front to back. The model stores back to front |
| Add a shortcut | [Keyboard](../src/ui/keyboard.js), [tool keys](../src/ui/shortcut-help.js), [shortcut dialog](../src/index.html) | Protect typing, modal focus, and active gestures |
| Change brush controls | [Tool selection](../src/ui/tools.js), [picker](../src/ui/brush-picker.js), [samples](../src/ui/samples.js), [palette](../src/ui/palette.js), [help](../src/ui/help.js) | Brush choice affects future strokes. Medium applies to the sheet |
| Update local saves | [Drawing format](../src/model/drawing.js), [storage](../src/editor/storage.js), [state](../src/editor/state.js), [history](../src/editor/history.js) | Retain legacy per-stroke modes and the drawing behind a study |
| Change exports | [Download controls](../src/ui/download.js), [SVG path recorder](../src/export/svg.js) | Wait for a completed raster frame. Preserve SVG group order |
| Change studio artwork | [Studies](../src/studies/drawings.js), [playback](../src/studies/playback.js), [preview worker](../src/workers/studies.js), [tool vine](../src/ui/tool-vine.js) | Reuse the brush renderer and respect reduced motion |
| Adjust layout | [Studio](../src/styles/studio.css), [brushes](../src/styles/brushes.css), [layers](../src/styles/layers.css) | Keep stylesheet order and test compact controls |

## Add a species

Append a profile to [species.js](../src/catalog/species.js). Leave index 8 for tulips and index 30 for the generic leaf. The picker uses `flowerIds` and skips the leaf. Add matching foliage, center, petal form, and bloom plan entries. Set `centerRatio` at the new numeric index, leaving index 30 unused. Use zero for an optional center. Review the initial stroke angle and hint. Update the species count in the page description, documentation, and any fixed-size test cases.

Run [catalog](../tests/catalog.test.js), [bloom](../tests/bloom.test.js), and [brush](../tests/brushes.test.js) coverage. Try one guided bloom and one freehand bloom. Check all ten media, layer selection, and SVG output.

## Change the editor safely

The current sheet lives in `studio.items` with a single `studio.mode`. Append new modes in [state.js](../src/editor/state.js), [options.js](../src/media/options.js) and [finish.js](../src/media/finish.js) in the same order. Saved IDs and mode numbers are persistent. Each stroke retains its points, pigment, seed, and parameters. Snapshots share references. Replace changed strokes and arrays so undo and partial redraw can identify a change. A drag or held arrow should create one undo step.

Run `npm test` before `npm run build`. [check.js](../scripts/check.js) checks physical script length and links the browser entry points without running DOM code. [build.js](../scripts/build.js) copies only the app into the deployment directory. Test a reload, an interrupted drag, a rapid style switch, and all three download options in a browser.
