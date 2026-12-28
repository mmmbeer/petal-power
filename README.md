# PetalPower

[Open PetalPower](https://petals.fairway3games.com) · [Painting guide](docs/guide.md) · [Code map](docs/code-map.md)

Paint flowers one stroke at a time. Choose from 31 flower brushes, draw a petal from base to tip, then tap the guide ring to add the next petal. Each stroke stays editable. Switch the whole drawing between watercolor, colored pencil, vector, oil paint, woodblock ink, markers, pen, graphite, stained glass, and spray paint.

[![Wildflower corner in PetalPower with the Plumeria brush and watercolor controls](docs/images/studio.jpg)](docs/images/studio.jpg)

## Try it

1. Click the flower beside **PetalPower** and open **Wildflower corner** to explore the drawing above.
2. Press **6** to select a petal. Drag a white point to bend it or use the dotted handle in **Layers** to move it behind another petal.
3. Press **I** to change illustration style. Press **X** to export a PNG with paper, a transparent PNG, or an SVG in vector style.
4. Click the flower again and choose **Return to my drawing**.

The browser saves one working drawing locally. Export a copy before clearing site data or changing devices. See [painting a plumeria](docs/guide.md#paint-a-plumeria), [editing layers](docs/guide.md#edit-parts-and-layers), and the [shortcut list](docs/guide.md#keyboard-shortcuts).

## Run locally

Use Node.js 22 or newer for checks and builds. The app has no package dependencies. From the repository root, run the following commands. The example uses Python 3 as a local HTTP server.

```sh
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost:8080](http://localhost:8080/). For a shorter edit cycle, serve `src` in place of `dist` and reload after each change. Use HTTP so the browser can load ES modules and workers.

## Make a change

Start with the [code map](docs/code-map.md). Edit [src](src/), then run `npm test`. The tests check module links, the 500-line script limit, brush geometry, paint effects, saved drawings, and editing behavior. The module check uses Node's experimental VM module API, which may print a warning.

`npm run build` replaces `dist/` with the static app. Publish only that directory. Keep the relative paths intact and serve JavaScript with a JavaScript MIME type.

## Repository and credits

Issue and pull request creation is limited to collaborators. [Report security concerns privately](SECURITY.md).

The studio includes [Berkshire Swash](src/assets/fonts/berkshire-swash-LICENSE.txt), [Caveat](src/assets/fonts/caveat-LICENSE.txt), [DM Sans](src/assets/fonts/dm-sans-LICENSE.txt), and [Fraunces](src/assets/fonts/fraunces-LICENSE.txt). Open **Brush styles** and choose **Brush references** for the research behind the procedural shapes and paint effects.
