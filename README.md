# PetalPower

[Open PetalPower](https://petals.fairway3games.com) · [Illustrated flower guide](https://petals.fairway3games.com/about/#flowers) · [Painting guide](docs/guide.md) · [Code map](docs/code-map.md)

Paint flowers one stroke at a time. Choose from 31 flower brushes, draw a petal from base to tip, then tap the guide ring to add the next petal. Each stroke stays editable. Switch the whole drawing between watercolor, colored pencil, vector, oil paint, woodblock ink, markers, pen, graphite, stained glass, spray paint, embroidery, cut paper, pressed flowers, quilling, batik, gouache and tile mosaic.

[![A watercolor field painted with PetalPower brushes](src/assets/flowers/field.jpg)](https://petals.fairway3games.com/about/)

## Explore the flowers

Choose **About** in the studio footer to browse all 31 brushes. Each guide includes an app-rendered watercolor, botanical notes with citations to Wikipedia and plant references, the starting colors, three illustrated stages and a painting exercise. Use **Paint with** to select that brush in the studio. Your drawing and illustration style stay in place.

Compare the [open Rose](https://petals.fairway3games.com/flowers/rose/) with the [upright Red Rose](https://petals.fairway3games.com/flowers/red-rose/), or try the [hanging Bluebell](https://petals.fairway3games.com/flowers/bluebell/). The [Plumeria guide](https://petals.fairway3games.com/flowers/plumeria/) shows how to paint a five-petal pinwheel.

## Studio controls

- **Build a bloom.** Stroke help shows the first drag and the taps that follow. With snapping on, touch near the same flower’s base to keep adding petals. The studio allows for small finger movements. Red Rose starts with a rolled bud. Tulip builds a cup with an optional center.
- **Draw foliage.** Stems smooth tight turns and vines follow loops. Attach leaves and branches along either path. Bend a parent stem to move its branches. Rose stems have hooks. Select an older stem and choose **Smooth stem** to simplify it.
- **Edit a group.** Press **6** and hover to preview outlines. Click a gold dot for the whole flower, then Ctrl-click or Command-click to change the selection. Move, rotate, recolor, duplicate, reorder or delete the group. Drag layer handles to change painting order.
- **Adjust the sheet.** Open the gear beside **Illustration style**. Release a slider to repaint. Adjust watercolor bleed, graphite softness, marker overlap, pen line weight, woodblock grain direction, scale and borders, glass lead weight or spray overpaint color. For tile mosaics, adjust tile size, grout width and grout color. Choose cardstock, construction paper or crepe paper for cutouts. Compare [oil, pencil and craft techniques](docs/materials.md) with physical examples. Set the shadow angle and strength for the sheet and choose which layers cast shadows.
- **Follow the painted controls.** The toolbar vine grows at startup. Leaves mark active tools and open the three export options. A daisy shows when longer redraws are in progress.

[![Wildflower corner in PetalPower with the Plumeria brush and watercolor controls](docs/images/studio.jpg)](docs/images/studio.jpg)

## Try it

1. Click the flower beside **PetalPower** and open **Wildflower corner** to explore the drawing above.
2. Press **6** to select a petal. Drag a white point to bend it or use the dotted handle in **Layers** to move it behind another petal.
3. Press **I** to change illustration style. Press **X** to export a PNG with paper, a transparent PNG, or an SVG in vector style.
4. Click the flower again and choose **Return to my drawing**.

The browser saves one working drawing locally. Export a copy before clearing site data or changing devices. See [painting a plumeria](docs/guide.md#paint-a-plumeria), [editing layers](docs/guide.md#edit-parts-and-layers), and the [shortcut list](docs/guide.md#keyboard-shortcuts).

## Run locally

Use Node.js 22 or newer for checks and builds. Building, testing and running the studio require no package installs. From the repository root, run the following commands. The example uses Python 3 as a local HTTP server.

```sh
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost:8080](http://localhost:8080/). Open [About](http://localhost:8080/about/) to test the guide. Rebuild after changes. Serving `src` alone omits the guide, metadata and sitemap. Use HTTP so the browser can load ES modules and workers.

## Make a change

Start with the [code map](docs/code-map.md). Edit [src](src/), then run `npm test`. The tests check module links, the 500-line script limit, brush geometry, paint effects, saved drawings, and editing behavior. The module check uses Node's experimental VM module API, which may print a warning.

`npm run build` replaces `dist/` with the static app. Publish only that directory. Keep the relative paths intact and serve JavaScript with a JavaScript MIME type.

## Publish and maintain the guide

Host the built directory at the site root. Serve directory index files at their trailing-slash URLs and return HTTP 404 for missing pages. The build generates the [sitemap](https://petals.fairway3games.com/sitemap.xml), [robots.txt](https://petals.fairway3games.com/robots.txt), canonical links, structured data and social previews. Brush shortcuts such as [Red Rose](https://petals.fairway3games.com/?flower=red-rose) use the studio’s canonical URL.

The artwork is checked in. See [guide generation and artwork](docs/code-map.md#guide-generation-and-artwork) to refresh it or add a flower.

## Repository and credits

Issue and pull request creation is limited to collaborators. [Report security concerns privately](SECURITY.md).

The studio includes [Berkshire Swash](src/assets/fonts/berkshire-swash-LICENSE.txt), [Caveat](src/assets/fonts/caveat-LICENSE.txt), [DM Sans](src/assets/fonts/dm-sans-LICENSE.txt), and [Fraunces](src/assets/fonts/fraunces-LICENSE.txt). Open **Brush styles** and choose **Brush references** for the research behind the procedural shapes and paint effects.
