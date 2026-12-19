# Ostrel Coffee

The café in [/web-design/#preview](https://nuxyautomation.com/web-design/#preview) is a fictional NUXY demonstration. Its hours, menu, address and packaging are illustrative. The two café actions open local details and send nothing.

## Design

GetLayers MCP provided the composition and motion references. The [Brewns coffee study](https://www.getlayers.ai/?layer=brewns) informed the pouch lift, turning product and drifting beans. The Artist split composition keeps the copy and actions together. The Lumora photographic composition leaves the scene controls at the foot of the image. Desert Sediment, Crimson Ember and Noir Vermillion informed the café colors. The NUXY frame keeps the site's existing Relay style.

The Ostrel sun mark, label, pouch, beans and implementations are original. The paper folds, sealed edges, printed front, side gussets, bean grooves and lighting were modeled and rendered in Blender Cycles. The browser displays local images. No hosted renderer, external API, generative service or WebGL runtime is needed.

## Files in `public/images/ostrel/`

Each photograph has 640 and 1200 pixel wide WebP versions. The photography is used under the [Unsplash License](https://unsplash.com/license).

| File stem | Photographer and source |
| --- | --- |
| `pour` | [juan saav, pouring coffee into a cup](https://unsplash.com/photos/pouring-coffee-from-a-pour-over-brewer-into-a-cup-K_fBw528-Bg) |
| `bloom` | [Marie G., hot water poured into a filter](https://unsplash.com/photos/hot-water-being-poured-into-a-coffee-filter-Vng-FEmAZZQ) |
| `roast` | [Ahmet Yüksek, beans in warm light](https://unsplash.com/photos/coffee-beans-in-warm-light-1aR-_ixEtH8) |

The static pouch is `ostrel.webp` at 560 × 800. Two views of a modeled bean supply the foreground. The optional `turn.webp` strip contains 29 views at 350 × 500 each, spaced 3° apart from −42° to +42°. Frame 8 matches the still. If the strip changes, keep the frame count and width in sync in `ostrel.ts` and `ThreeLevels.astro`.

## Tier references

Checked on 2026-12-19 UTC against [Business](https://nuxyautomation.com/business-websites/), [Signature](https://nuxyautomation.com/signature-websites/) and [Immersive](https://nuxyautomation.com/immersive-websites/), plus `src/data/tiers.ts`. The three designs demonstrate motion within one section. All-page choreography and a custom configurator are outside this example.
