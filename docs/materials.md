# Comparing illustration techniques

Use the [illustration settings](guide.md#choose-a-finish) to compare the same drawing across media. The [renderers](../src/render/) use the stroke paths, colors and seeds in the drawing. No photos, precomputed textures or third-party drawing engines ship with these techniques. The links below document the research, code and physical examples used for comparison.

## Watercolor

Compare the broad transitions and small dark accents in [Sara Corren’s hibiscus study](https://www.saracorren.com/blog/hibiscus-watercolour-studies). The [brush](../src/render/petal-detail.js) lays down overlapping washes of different lengths. A second pass of water lifts some of the color. [Moving pigment](../src/wash/settle.js) gathers where a wet area meets a drying edge. The [paper finish](../src/media/watercolor.js) leaves lighter fibers in dilute passages and darker grains in depressions. See [Winsor & Newton’s examples of granulation](https://www.winsornewton.com/blogs/guides/granulation-techniques-watercolour).

## Oil paint

Look at the curved strokes and short ridges along the petals in [Blooming Bouquet](https://montcarta.com/products/blooming-bouquet-textured-floral-oil-painting). In PetalPower, [broad strokes](../src/render/petal-pigments.js) lay down mixed color from the tip inward. Shorter strokes cross the joins. The [brush](../src/render/marks.js) spreads at contact and separates into tufts as it lifts. The [oil finish](../src/media/oil.js) estimates paint height from the ridges across those strokes. The shadow direction determines which side catches the light.

## Colored pencil

Compare the pale margins and dark folds in [Neha Subramaniam’s Stargazer Lily](https://www.skillshare.com/en/classes/stargazer-lily-colored-pencil-tutorial/1384484211). Each [group of pencil strokes](../src/render/petal-pigments.js) follows the bend of the petal. Shorter strokes work back into the throat. The [paper finish](../src/media/pencil.js) leaves small gaps at light pressure. Heavier pressure fills them and blends nearby pigment to simulate burnishing.

## Embroidery

[Embroidery modeling and rendering](https://graphicsinterface.org/proceedings/gi2012/gi2012-17/), [Ink/Stitch satin columns](https://inkstitch.org/docs/stitches/satin-column/) and [PEmbroider](https://github.com/CreativeInquiry/PEmbroider) informed the direction and spacing of the threads.

Compare the raised rims of [Mary Corbet’s Mission Rose](https://www.needlenthread.com/2013/06/mission-rose-satin-stitching.html) with the shading in this [long-and-short flower study](https://burdastyle.ru/master-klassy/vyshivka/kak-vyshit-cvetok-gladyu-master-klass-dlya-nachinayushchih_27141/). Long-and-short stitches fan toward the tip. PetalPower keeps a crosswise fill. The [satin rows](../src/render/craft/satin.js) gradually change angle like [turned satin stitch](https://rsnstitchbank.org/stitch/turned-satin-stitch). They stop at each margin and resume across gaps in split tips. A moving highlight on each ply follows the direction of the thread.

A [split stitch foundation](https://rsnstitchbank.org/stitch/split-stitch) usually sits under satin. For a visible border, the [edge renderer](../src/render/craft/stem-stitch.js) works a separate [stem stitch](https://rsnstitchbank.org/stitch/stem-stitch) over the finished shape. Stitches overlap by half a length on straight sections and shorten on tight turns. Set **Outline weight** to zero to leave the fill exposed.

The [embroidery brush](../src/render/craft/embroidery.js) alternates diagonal [fishbone stitches](https://rsnstitchbank.org/stitch/fishbone-stitch) from the leaf tip toward the base. The sides cross at the midrib. Stem and vine wraps follow the local bend. The [French knots](https://rsnstitchbank.org/stitch/french-knot) at pollen and seed positions use a raised front wrap and a recessed center.

## Cut paper

[3D paper-cut modeling and animation](https://vis.cs.ucdavis.edu/papers/3d-papercut_2007.pdf) and [Paper.js](https://paperjs.org/features/) informed the use of separate contours for each layer. [Paper Fox](https://github.com/Leonxlnx/paper-fox) provided a procedural example.

Compare the stacked petals in [Astrobrights’ tropical flowers](https://www.astrobrights.com/inspiration/tropical-flowers) with the shaped tips in [Lia Griffith’s paper cosmos](https://liagriffith.com/paper-cosmos-flowers/). The [paper renderer](../src/render/craft/paper.js) keeps each piece close to the selected color. A crease changes the shading across the face. A second edge in the stock color gives the cut thickness. The shadow broadens toward the lifted tip.

The [stock profiles](../src/media/paper-stock.js) control thickness, fuzz and stiffness. The [paper grain](../src/render/craft/paper-grain.js) turns with each piece. Cardstock has a fine tooth. Construction paper has visible fibers and mottled pulp. Crepe paper has uneven parallel ridges. The [swatches](../src/ui/paper-picker.js) use the same red dye to show these differences.

## Pressed flowers

[Runions and colleagues](https://algorithmicbotany.org/papers/venation.sig2005.html) and a [space colonization implementation](https://github.com/shikharuniyal/procedural-leaf-venation) describe vein growth. PetalPower branches along the species' stored vein layout to keep bends and edits predictable. [Pressed Floral](https://pressedfloral.com/blogs/floral-preservation-guide/will-my-flowers-change-color-heres-the-truth) documents changes in color during preservation.

Look at the darker rims, fine veins and translucent petal faces in [Little Pressed Flower’s cosmos](https://www.littlepressedflower.co.uk/blog/10bestflowers) and [Mandy Disher’s pressed flowers](https://www.mandydisher.com/Images/Pressed-flower-art). PetalPower varies [tissue thickness and creases](../src/render/craft/pressed.js) along each blade. Earlier layers show through the petal face more clearly than through the veins and margins. Leaves retain a network of smaller veins between the main branches. Stems and flower centers stay denser.

## Quilling

Compare [Entagma's paper spiral construction](https://www.sidefx.com/tutorials/quilling-paper-spiral-mosaic/) and [paper-quilling-art](https://github.com/pissang/paper-quilling-art) with Azlina Abdul's [teardrop](https://azlina-lin.blogspot.com/2019/04/teardrop-swirl-quilling-flower-tutorial.html) and [marquise](https://azlina-lin.blogspot.com/2016/08/marquise-shaped-malaysian-flower.html) examples.

The [quilling renderer](../src/render/craft/quilling.js) follows the [eccentric coil and teardrop](https://www.paperquilling.ca/shop/index.php?main_page=quilling_basics) and the two pinches of a [marquise leaf](https://www.aic.sg/wp-content/uploads/2023/11/Art-Ageing-Wellbeing-Toolkit.pdf#page=68). Compare the space at each pinch with the [photographed petals](https://www.instructables.com/Small-and-Delicate-Quilled-Flowers/). The outer turn lies close to the casing. The inside turns can spread farther apart.

The renderer measures each turn as a fraction of the available span between the two sampled edges. This applies the taper once. The inner windings smooth out small teeth and pleats. The last turn ends at the base. Broad leaves pair rows of [comb loops](https://www.crafts-beautiful.com/blog/9-of-the-easiest-quilling-tutorials-for-beginners) inside a set of binding strips. Flower disks follow the actual rim. Stalks use parallel strips.

[Layer compositing](../src/render/stroke.js) reduces the visibility of lower layers inside each outline before painting the new strips. It applies the same attenuation to the shadow map. Empty areas stay transparent in a PNG. The default transmits 35% per overlapping shape at full stroke opacity. This percentage is a drawing convention. The renderer does not simulate collisions in three dimensions.

## Batik

[Museum Batik Indonesia](https://artsandculture.google.com/story/CwWRz0YynMZ-yQ) explains how artisans apply hot wax with a canting to protect areas of cloth from dye. Look at how the marks follow the contours in [this hand-dyed Javanese cotton](https://www.rosily.co.jp/SHOP/NRA946-052.html). The pale dots and short lines remain legible even where a leaf narrows.

PetalPower builds [separate color regions](../src/render/craft/batik.js) for the petal face, the scalloped fan at its base and a dark border. Adjacent lobes share curved seams. The [wax tool](../src/render/craft/canting.js) varies pressure along each stroke and tapers the line as the pen lifts. A run of dots starts with a fuller drop. The marks spread out as the pen moves faster, with gaps between runs along the border. Each drop has a short tail in the direction of travel. **Wax pattern density** adjusts the decorative fill independently of the main lines.

The [fabric finish](../src/media/batik.js) alternates horizontal and vertical threads across the whole drawing. A small amount of dye travels along the upper thread at each crossing. The fine cracks use interrupted boundaries between irregular cells, informed by [Rendering Cracks in Batik](https://sheelaghcarpendale.ca/innovis/uploads/Publications/Publications/Wyvill-Overveld-Carpendale-Batik-Renderings.2004.pdf). These effects approximate wax and successive dye baths. They do not model wax temperature or dye chemistry.

## Gouache

Compare the broad masses of pink and the smaller accents in [this hibiscus painting](https://www.etsy.com/listing/1452736358/original-pink-hibiscus-gouache-painting). The [Artists & Illustrators flower demonstration](https://www.artistsandillustrators.co.uk/how-to/watercolour/how-to-paint-flowers-in-gouache/) shows how opaque layers establish the form before a drier brush picks out details.

The [gouache renderer](../src/render/craft/gouache.js) mixes a small palette for each blade. The first pass blocks in the color. A second pass crosses the joins with shorter strokes, followed by accents in the throat, on folded rose petals and on the lit side of a leaf. As the [flat brush](../src/render/craft/gouache-brush.js) runs out of paint, gaps open between groups of hairs. The previous layer shows through. The matte paper finish varies slightly with the tooth of the paper.

## Tile mosaic

Compare the curving rows in [Tiny Tile Mosaics’ sunflower](https://www.tinytilemosaics.com/product/october-12-micro-mosaics/) with the staggered pieces in [Mosaic Natural’s chamomile](https://www.mosaicnatural.com/mosaics/arched-chamomile-mosaic-fl051). The direction of the rows is called *andamento*. [The Mosaic Store’s guide to curved cuts](https://www.themosaicstore.com.au/blogs/mosaic-tips-techniques/how-to-create-curves-in-mosaics) shows how tapered pieces keep the grout narrow on bends.

Each petal supplies its own curved rows. The outer rows reach the tip and the inner rows turn back sooner. Shared joints divide adjacent tiles. The renderer trims the corners, chips some edges and lights each glazed face separately. Seed heads use rings of small pieces. Thin stems use a single row. The renderer leaves unpainted space between flowers and inside open shapes clear.
