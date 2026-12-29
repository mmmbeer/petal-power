# PetalPower code map

[Overview](../README.md) · [Painting guide](guide.md) · [Tests](../tests/)

Start at [index.html](../src/index.html) for the controls and [main.js](../src/main.js) for startup. The browser loads native ES modules. Imports for document commands, sliders, selection actions, downloads, and keyboard controls register their handlers. Startup restores the drawing, builds the pickers, lays out the paper, and starts the painting and study previews.

## Trace a stroke

1. [pointer.js](../src/editor/pointer.js) captures the pointer and routes a gesture to painting, selection, erasing, or panning. [stroke.js](../src/editor/stroke.js) records the brush parameters and seed, samples the path, and commits one part.
2. [draft.js](../src/editor/draft.js) fits the gesture with [bloom.js](../src/guides/bloom.js) or [tulip.js](../src/guides/tulip.js). It masks the draft behind foreground parts. [layers.js](../src/model/layers.js) determines the insertion index.
3. [render.js](../src/editor/render.js) schedules work and tracks the last complete frame. [bounds.js](../src/editor/bounds.js) computes which region needs repainting. [render/stroke.js](../src/render/stroke.js) paints one stroke with the chosen medium.
4. [shape.js](../src/geometry/shape.js) routes the fitted [axis](../src/geometry/axis.js) through [blade](../src/geometry/blade.js), [petal](../src/geometry/petal.js), or [stem](../src/geometry/stem.js) geometry. New stems use a [smooth fit](../src/geometry/stem-path.js) with one to four lateral bends. Vines and older freehand stems keep their local controls. Both use [distance-based sampling](../src/geometry/runner.js) for rendering and attachments. Centers use [their own bounds](../src/geometry/center.js) and [form dispatch](../src/render/centers/index.js).
5. [tile-pool.js](../src/editor/tile-pool.js) sends padded regions to the [finish worker](../src/workers/finish.js) or processes them locally. [finish.js](../src/media/finish.js) selects the medium. The editor discards stale results when another job replaces the drawing.

## Interactive rendering

[Performance audit](performance.md) records the benchmark and remaining limits. [Frame scheduling](../src/editor/preview-frame.js) coalesces input. [Edit previews](../src/editor/edit-preview.js) use a separate canvas until [render.js](../src/editor/render.js) presents the finished image. [Stamp storage](../src/editor/stamps.js) retains unfiltered pigment, before shadow masking. [Style swatches](../src/render/swatch.js) run in a [worker](../src/workers/swatches.js) with a [picker fallback](../src/ui/media.js).

## Find the change

| Task | Start here | What to preserve |
| --- | --- | --- |
| Add or tune a flower | [Species](../src/catalog/species.js), [forms](../src/catalog/forms.js), [plans](../src/catalog/plans.js) | Stable numeric IDs and matching names across tables |
| Change pigment patterns | [Pigment](../src/render/pigment.js), [surface](../src/render/surface.js), [petal detail](../src/render/petal-detail.js) | Use the stroke seed and local surface coordinates |
| Add a center | [Dispatch](../src/render/centers/index.js), [brushes](../src/render/centers/brushes.js), [disks](../src/render/centers/disks.js), [stamens](../src/render/centers/stamens.js), [folds](../src/render/centers/folds.js), [glass centers](../src/render/centers/glass.js) | Keep marks inside the selection and repaint bounds |
| Adjust illustration settings | [Controls](../src/ui/style-options.js), [release handling](../src/ui/range-commit.js), [options](../src/media/options.js) | Save settings by medium and invalidate cached frames on change |
| Change loading feedback | [Daisy drawing](../src/ui/daisy.js), [activity](../src/ui/progress.js), [motion](../src/styles/progress.css) | Build embeds the Daisy brush and center before the first module loads. Preserve the short delay and reduced motion |
| Change the export vine | [Menu](../src/ui/menu.js), [vine](../src/ui/export-vine.js), [leaf styles](../src/styles/foliage.css) | Keep the button roots and growth timing tied to the same stem joints |
| Fit the tool vine | [Layout](../src/ui/vine-layout.js), [animation](../src/ui/tool-vine.js) | Measure the button and attach the twig to its selection leaf |
| Change watercolor | [Brush pulls](../src/render/petal-detail.js), [load](../src/wash/load.js), [settle](../src/wash/settle.js), [dry](../src/wash/dry.js), [paper effects](../src/media/watercolor.js) | Stroke drying precedes whole-image filtering |
| Tune stem outlines | [Stem frame](../src/geometry/stem.js), [species details](../src/geometry/stem-detail.js) | Keep the silhouette shared by picking, paint and export |
| Attach a leaf or branch | [Snapping](../src/editor/snapping.js), [attachments](../src/model/attachments.js) | Keep the parent key independent of layer order and paint seed. Start each edit from the original snapshot |
| Tune Red Rose | [Folds](../src/catalog/rose.js), [geometry](../src/geometry/rose.js), [paint](../src/render/rose.js) | Keep both margins attached to the same base and tip |
| Tune pen, marker and graphite | [Stroke techniques](../src/render/techniques.js), [pen and marker contours](../src/render/ink-contour.js), [marker paths](../src/render/marker-paths.js), [marker ink](../src/render/marker.js), [print](../src/media/print.js), [graphite shading](../src/media/graphite.js), [paper blending](../src/media/blend.js) | Keep tile noise in paper coordinates |
| Edit woodblock borders | [Key line](../src/render/wood-key.js), [center materials](../src/render/centers/materials.js), [techniques](../src/render/techniques.js), [settings tests](../tests/illustration-settings.test.js) | Blackness and thickness are independent. Zero thickness removes outlines. Keep all parts consistent |
| Tune woodblock | [Pigments](../src/render/block-ink.js), [carved shapes](../src/render/woodcut.js), [black outlines](../src/render/wood-key.js), [wood grain](../src/media/wood-grain.js), [ink contact](../src/media/woodcut.js) | Carve in stroke coordinates and apply grain in paper coordinates |
| Adjust glass and spray colour ramps | [Shared palette](../src/render/palette.js) | Preserve the selected hue through shaded folds and bright rims |
| Tune stained glass | [Pane geometry](../src/render/glass.js), [glass lighting](../src/media/glass.js), [lead profile](../src/media/lead.js) | Changing lead width invalidates the stroke cache |
| Tune tile mosaics | [Blade contours](../src/render/mosaic/blade.js), [tile rows](../src/render/mosaic/rows.js), [centers](../src/render/mosaic/centers.js), [cuts and glaze](../src/render/mosaic/tile.js) | Keep layout independent of grout color and lighting. Check [mosaic tests](../tests/mosaic.test.js) |
| Change overpaint colors | [Swatches and custom picker](../src/ui/color-picker.js), [settings](../src/ui/style-options.js), [defaults](../src/media/options.js) | Store the color with the spray settings. Keep turquoise for existing drawings without a saved color |
| Tune spray paint | [Nozzle passes](../src/render/aerosol.js), [outlines and runs](../src/render/graffiti.js), [mist and droplets](../src/media/spray.js) | Allow three blur radii of padding at maximum overspray |
| Change embroidery, cut paper, pressed flowers, quilling, batik or gouache | [Material paths](../src/render/craft/index.js), [center brushes](../src/render/craft/centers.js), [tile finishes](../src/media/craft.js), [research and comparisons](materials.md) | Match the order in the style list. Apply transparency to the complete stamp before compositing. Keep marks seeded independently of center placement. |
| Change quilling coils, leaf loops or visibility through gaps | [Strip geometry](../src/render/craft/quilling.js), [layer composition](../src/render/stroke.js), [coil tests](../tests/quilling.test.js) | Fit turns to both sampled edges. Keep the paper opacity independent of the visibility of earlier layers. |
| Change pressed flowers | [Tissue and veins](../src/render/craft/pressed.js), [center details](../src/render/craft/centers.js), [layer opacity](../src/render/stroke.js) | Apply local translucency before compositing. Keep color fading in the tile pass. |
| Change batik | [Dye shapes](../src/render/craft/batik.js), [wax lines and drops](../src/render/craft/canting.js), [fabric finish](../src/media/batik.js) | Place designs in petal coordinates. Keep threads aligned across tiles and overlapping layers. |
| Change gouache | [Color and strokes](../src/render/craft/gouache.js), [flat brush](../src/render/craft/gouache-brush.js), [center marks](../src/render/craft/centers.js), [tests](../tests/gouache-batik.test.js) | Keep brush placement independent of bristle detail. Apply opacity once to each complete mark. |
| Tune cut paper | [Stocks](../src/media/paper-stock.js), [swatches](../src/ui/paper-picker.js), [cuts and shadows](../src/render/craft/paper.js), [grain](../src/render/craft/paper-grain.js), [guided outlines](../src/editor/outline.js) | Keep the swatches and the canvas on the same stock profile |
| Tune pencil or oil | [Pigment passes](../src/render/petal-pigments.js), [brush geometry](../src/render/marks.js), [pencil](../src/media/pencil.js), [oil](../src/media/oil.js), [fields](../src/media/fields.js) | Update filter padding in finish.js if sample reach changes |
| Edit paths | [Picking](../src/editor/picking.js), [handles](../src/editor/handles.js), [dragging](../src/editor/transform.js), [transform math](../src/model/transform.js) | Compute each change from the original gesture |
| Change selection or layer order | [Flower membership](../src/model/selection.js), [hit targets](../src/editor/targets.js), [guides](../src/editor/handles.js), [Commands](../src/editor/commands.js), [list](../src/ui/layer-list.js), [drag](../src/ui/layer-drag.js), [order](../src/editor/order.js) | Rows run front to back. The model stores back to front |
| Add a shortcut | [Keyboard](../src/ui/keyboard.js), [tool keys](../src/ui/shortcut-help.js), [shortcut dialog](../src/index.html) | Protect typing, modal focus, and active gestures |
| Change touch targets | [Pointer type](../src/editor/pointer.js), [touch tolerance](../src/editor/flower-tap.js), [commit](../src/editor/stroke.js), [draft](../src/editor/draft.js), [tests](../tests/flower-tap.test.js) | With snapping on, allow 26 CSS pixels to the nearest matching base and 8 pixels of drift. Resolve the wider target only for taps. Preserve mouse, stylus and drag placement |
| Change the tap demonstration | [Demo sequence](../src/guides/tap-demo.js), [playback](../src/ui/help.js), [tests](../tests/tap-demo.test.js) | Replay guided strokes without writing history. Respect the tulip cup, the first Red Rose fold and flowers without automatic centers |
| Update stem and vine hints | [Example strokes](../src/guides/runner-demo.js), [playback](../src/ui/runner-help.js), [stroke help](../src/ui/help.js) | Use the brush geometry and draw only on the temporary preview |
| Change brush controls | [Tool selection](../src/ui/tools.js), [picker](../src/ui/brush-picker.js), [samples](../src/ui/samples.js), [palette](../src/ui/palette.js), [help](../src/ui/help.js) | Brush choice affects future strokes. Medium applies to the sheet |
| Update local saves | [Drawing format](../src/model/drawing.js), [storage](../src/editor/storage.js), [state](../src/editor/state.js), [history](../src/editor/history.js) | Retain legacy per-stroke modes and the drawing behind a study |
| Change exports | [Download controls](../src/ui/download.js), [SVG path recorder](../src/export/svg.js) | Wait for a completed raster frame. Preserve SVG group order |
| Change studio artwork | [Studies](../src/studies/drawings.js), [playback](../src/studies/playback.js), [preview worker](../src/workers/studies.js), [tool vine](../src/ui/tool-vine.js) | Reuse the brush renderer and respect reduced motion |
| Adjust layout | [Studio](../src/styles/studio.css), [brushes](../src/styles/brushes.css), [layers](../src/styles/layers.css) | Keep stylesheet order and test compact controls |

## Guide generation and artwork

1. [Build entry](../scripts/build.js) calls [site.js](../scripts/site.js) to copy the app, version the module graph and insert the studio metadata and loading daisy. The [About link](../src/index.html) opens the guide separately to preserve the editor tab.
2. [Pages](../scripts/guide/pages.js) turns the picker's flower IDs into an alphabetical About directory and one static article per brush. It reads [botanical notes and exercises](../scripts/guide/notes.js), the bloom plan, the center ratio and the natural palette. The [guide stylesheet](../src/styles/guide.css) handles the step images and phone layout. No editor code runs on these pages.
   [Plant profiles](../scripts/guide/botany.js) supply the detailed botanical text and Wikipedia topic. [References](../scripts/guide/references.js) turns numbered citations into links, a source list and structured article citations. Use [1] for Wikipedia, [2] for the plant profile in the notes and [3] onward for additional sources. Check each claim against the cited page.

3. [Slugs](../src/catalog/slug.js) map flower names to directory names, artwork and brush shortcuts. [Startup](../src/main.js) matches the flower query against the catalog after restoring the drawing and before resetting brush colors. Preserve published URLs if a display name changes.
4. [Search metadata](../scripts/guide/search.js) owns the public origin, canonical URLs, Open Graph and X cards, JSON-LD, image sitemap and crawler directives. The studio and About share the field. Each article uses its own portrait. Keep the noindex 404 outside the sitemap.
5. [Asset tests](../tests/assets.test.js) build in a temporary directory. They check links, image paths, every brush shortcut, unique titles and descriptions, structured data and the sitemap. Rebuild and serve the site root before checking the layout.

[Artwork generation](../scripts/guide/artwork.js) uses [guided strokes](../src/guides/bloom.js), [tap sequences](../src/guides/tap-demo.js) and the studio’s [watercolor study renderer](../src/studies/paint.js). It renders a 560-pixel portrait and a strip with the first and middle stages for each brush. The field uses a separate seeded arrangement of petals, centers, leaves and stems. Icons come from the studio emblem.

To regenerate the [checked-in images](../src/assets/flowers/), run these commands from the repository root. The optional Canvas package supplies a drawing surface for Node. Normal builds use the existing images.

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100
node scripts/guide/artwork.js
npm test
npm run build
```

Pass `portraits` to regenerate flower studies and icons only, or `field` for the 1,200 × 630 JPEG. Inspect pale edges, clipping and layer order before committing new images.

## Add a species

Append a profile to [species.js](../src/catalog/species.js). Leave index 8 for tulips and index 30 for the generic leaf. The picker uses `flowerIds` and skips the leaf. Add matching foliage, center, petal form, and bloom plan entries. Set `centerRatio` at the new numeric index, leaving index 30 unused. Use zero for an optional center. Review the initial stroke angle and hint. Add a botanical example, source, description, painting exercise and comparison in the guide notes. Regenerate portraits and update documentation and fixed-size tests. The build derives the directory and metadata counts from the catalog.

Run [catalog](../tests/catalog.test.js), [bloom](../tests/bloom.test.js), and [brush](../tests/brushes.test.js) coverage. Try one guided bloom and one freehand bloom. Check all seventeen media, layer selection, and SVG output.

## Change the editor safely

The current sheet lives in `studio.items` with a single `studio.mode`. Append new modes in [state.js](../src/editor/state.js), [options.js](../src/media/options.js) and [finish.js](../src/media/finish.js) in the same order. Saved IDs and mode numbers are persistent. Each stroke retains its points, pigment, seed, and parameters. Snapshots share references. Replace changed strokes and arrays so undo and partial redraw can identify a change. A drag or held arrow should create one undo step.

Run `npm test` before `npm run build`. [check.js](../scripts/check.js) checks physical script length and links the browser entry points without running DOM code. [build.js](../scripts/build.js) builds the studio and static guides in `dist/`. Test a reload, an interrupted drag, a rapid style switch, and all three download options in a browser.

## Media and layer lighting

- [Dry media](../src/render/dry-media.js) uses the blade surface to place crossing strokes. [Marks](../src/render/marks.js) models pressure, brush spread and individual tufts. [Oil](../src/media/oil.js) samples across local stroke directions for relief and along them for pigment.
- [Shadow settings](../src/model/shadows.js) travel in `options.shadow`. Omitted settings use the default. Only `castShadow: false` opts a layer out. The [shadow map](../src/render/shadows.js) tracks prior coverage and occlusion during stroke replay. Apply it once after medium conversion. Include the blur and displacement in both damage and source intersection checks.
- [SVG shadow masks](../src/export/shadows.js) refer to earlier layers by ID. Keep the shadow outside its own source group to avoid recursive references. [Shadow tests](../tests/shadows.test.js) cover ordering, storage and export.
- Reference implementations include [p5.brush](https://github.com/acamposuribe/p5.brush), [libmypaint](https://github.com/mypaint/libmypaint) and Photocraft's artistic and oil filters. The design also draws on [Sousa and Buchanan's pencil model](https://doi.org/10.1111/1467-8659.00386) and [IMPaSTo](https://gamma-web.iacs.umd.edu/IMPASTO/). PetalPower uses its own seeded paths and approximates relief without simulating fluid flow.
