# Comparing six illustration techniques

Use the [illustration settings](guide.md#choose-a-finish) to compare the same drawing across media. The [renderers](../src/render/craft/index.js) use the stroke paths, colors and seeds in the drawing. No photos, precomputed textures or third-party drawing engines ship with these techniques. The links below document the research, code and physical examples used for comparison.

## Embroidery

[Embroidery modeling and rendering](https://graphicsinterface.org/proceedings/gi2012/gi2012-17/), [Ink/Stitch satin columns](https://inkstitch.org/docs/stitches/satin-column/) and [PEmbroider](https://github.com/CreativeInquiry/PEmbroider) informed the direction and spacing of the threads.

In this [hand-stitched flower](https://burdastyle.ru/master-klassy/vyshivka/kak-vyshit-cvetok-gladyu-master-klass-dlya-nachinayushchih_27141/), light threads meet the entire petal margin. The first render gathered too many ends at the tip. The [revised stitches](../src/render/craft/embroidery.js) fan out to the rim, stagger the starts of adjacent rows and tuck into a seam on each leaf. Raised knots follow the original seed positions. Close up, individual filaments are represented by highlights along the thread.

## Cut paper

[3D paper-cut modeling and animation](https://vis.cs.ucdavis.edu/papers/3d-papercut_2007.pdf) and [Paper.js](https://paperjs.org/features/) informed the use of separate contours for each layer. [Paper Fox](https://github.com/Leonxlnx/paper-fox) provided a procedural example.

Compare the edges of the [layered tulip study](https://www.etsy.com/ca/listing/4456703041/3d-tulip-shadow-box-art-layered-paper). The first sheet looked flat. The [paper renderer](../src/render/craft/paper.js) now exposes a darker edge, a pale reverse side and a contact shadow. The crease catches light where the petal folds. Each floret has its own cut face. The sheet's adjustable cast shadow is separate from this edge relief.

## Pressed flowers

[Runions and colleagues](https://algorithmicbotany.org/papers/venation.sig2005.html) and a [space colonization implementation](https://github.com/shikharuniyal/procedural-leaf-venation) describe vein growth. PetalPower branches along the species' stored vein layout to keep bends and edits predictable. [Pressed Floral](https://pressedfloral.com/blogs/floral-preservation-guide/will-my-flowers-change-color-heres-the-truth) documents changes in color during preservation.

The [pressed specimens](https://daisyshop.co.uk/dried-flowers/pressed-flowers) retain distinct colors with darker overlaps and thin translucent margins. Reducing the brown mottling brought the cosmos closer to these samples. [Creases and vein forks](../src/render/craft/pressed.js) follow the blade. The entire mark transmits the colors beneath it, so moving one petal changes the overlap.

## Quilling

Compare [Entagma's paper spiral construction](https://www.sidefx.com/tutorials/quilling-paper-spiral-mosaic/) and [paper-quilling-art](https://github.com/pissang/paper-quilling-art) with Azlina Abdul's [teardrop](https://azlina-lin.blogspot.com/2019/04/teardrop-swirl-quilling-flower-tutorial.html) and [marquise](https://azlina-lin.blogspot.com/2016/08/marquise-shaped-malaysian-flower.html) examples.

The [rolled strip](../src/render/craft/paper.js) has an off-center eye and a raised paper edge. Pinching both ends forms a leaf. Earlier coils crossed through the front folds of the upright rose. Reserving the silhouette of each new petal keeps the holes open on transparent exports. The renderer fits coils to each individual stroke. It does not solve collisions in three dimensions.

## Batik

[Rendering Cracks in Batik](https://sheelaghcarpendale.ca/innovis/uploads/Publications/Publications/Wyvill-Overveld-Carpendale-Batik-Renderings.2004.pdf) describes wax fracture. [D3 Delaunay](https://github.com/d3/d3-delaunay) was a reference for cell edges. The [tile renderer](../src/media/craft.js) measures local distances to jittered sites and breaks up the seams according to dye variation.

In these [workshop examples](https://www.gigipayne.com/workshop/batik), the pale lines are more prominent than the fine cracks. The first render had a strong network of continuous dark lines. The revised finish interrupts and lightens them. The [wax paths](../src/render/craft/batik.js) taper along veins and widen into drops.

## Gouache

[Krita's bristle engine](https://docs.krita.org/en/reference_manual/brushes/brush_engines/bristle_engine.html), [p5.brush](https://github.com/acamposuribe/p5.brush) and [IMPaSTo](https://gamma-web.iacs.umd.edu/IMPASTO/) informed brush spread and pigment coverage.

Compare the short strokes and contrasting leaf colors in [floral gouache examples](https://www.kit101art.com/gouache-painting1.html). Early strokes ended at similar heights. The [brush](../src/render/craft/gouache.js) now varies the loading, splay and lift of each pass. Lighter paint crosses the base color, with broken dry accents at the tips. The finish stays matte.
