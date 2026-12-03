# Collection coverage

The saved catalog contains **8,639 browsable items**. Its 25 providers contribute 8,732 records. The build resolves 11 duplicate Aceternity block records and groups implementations of the same component across sources, leaving 8,606 catalog entries. Studio adds 33 standalone specimens. Palettes, typefaces, guidelines and registry addresses all count as entries. One component can have many runnable examples. [Provider records](../catalog/providers/) · [Coverage links in the gallery](../catalog/requested-links.json)

The initial inventory was collected on November 29, 2026 and updated against public indexes on December 1. A live comparison on December 3 found 641 shadcn directory entries, 1,024 Astryx registry entries and 3,320 Astryx Storybook entries. The archive holds 631, 1,023 and 3,305 respectively. All differences were additions at the publishers. The other five checked indexes matched. The counts below describe the saved collection. [Live index checker](../tools/check-collections.py)

## Components and design systems

### shadcn/ui

The main index lists 66 components. The union across its three implementations contains 67, with 198 implementation-specific documentation pages. Their 1,497 preview placements refer to 1,474 distinct example files. The archive also includes the registry-only Form and 30 blocks. The 27 blocks in the official gallery also run in its New York v4 default. Changing a Button implementation or example changes both the running preview and its source. The deprecated Radix and React Aria Toast pages point to Sonner. [Component index](https://ui.shadcn.com/docs/components) · [Pinned source](https://github.com/shadcn-ui/ui/tree/0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4)

| Collection | What is included |
| --- | --- |
| Charts and AI Elements | 68 gallery charts and two repository-only charts. The 21 AI Elements have 63 implementation documents and 96 examples. [Charts](https://ui.shadcn.com/charts) · [AI Elements](https://ui.shadcn.com/docs/ai-elements) |
| Colors and Typeset | 26 Tailwind families contain 286 steps, copyable as HEX, RGB, HSL or OKLCH. Five public Typeset samples and three repository-only samples run with their original formatting. [Colors](https://ui.shadcn.com/colors) · [Typeset](https://ui.shadcn.com/typeset) |
| Create and Shuffle | Create’s 24 configurations use eight visual codes and a separate base value. These and the 25 Shuffle codes expose their JSON and link to the original tool. [Create](https://ui.shadcn.com/create) |
| Registry Directory | 631 registered names, homepages and install URL patterns. Entries published by each individual registry are counted separately. The @7ovr detail, for example, lists 248 free items. [Registry Directory](https://ui.shadcn.com/r/registries.json) |

### Astryx

The inventory reconciles 107 gallery cards, 282 documentation sidebar symbols and 1,023 registry records. The registry contains 190 components, 92 hooks, 532 examples, 152 showcases and 57 templates. Components, hooks and templates form 339 browsable entries with examples attached. For 19 entries without a verified standalone example, the detail offers source and documentation, plus a related Storybook story or parent component where available. [Components](https://astryx.atmeta.com/components) · [Registry](https://astryx.atmeta.com/shadcn/registry.json)

The saved Storybook index matches 3,305 IDs, names, titles and types. Search locally and open a story at the publisher. Seven installable theme presets can be tried on buttons and type in light and dark mode. Chocolate is identified in the theme guide and distribution package. Local rendering uses version `0.7.17`. [Storybook index](https://astryx.atmeta.com/storybook/index.json)

### Base UI and Radix

- **Base UI** contains 37 components and four utilities. Of 259 style-specific examples in the pinned documentation source, 241 were also found on the published site. The remaining 18 are marked as repository examples in the chooser. CSP Provider links to its source documentation. Autocomplete groups CSS Modules and Tailwind under the same behavior. [Base UI docs](https://base-ui.com/react/components)
- **Radix Primitives** contains 30 components and five utilities. Thirty primary demos run in CSS Modules, CSS and Tailwind. There are 118 reference snippets. Five Slider snippets covering range, step, vertical orientation and form input also have a runnable adaptation alongside their original JSX. **Radix Themes** has 57 entries across layout, typography, components, utilities and ThemePanel. Its 319 published live JSX examples run locally. [Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction) · [Themes](https://www.radix-ui.com/themes/docs/overview/getting-started)
- **Radix Icons** offers SVG and React sources for 318 icons drawn on a 15 px grid. **Radix Colors** includes 31 families with light, dark, alpha, sRGB and P3 values, plus black and white alpha for 33 families and 3,024 packaged values. Names follow the distributed CSS. The black and white alpha scales are shared across themes. [Icons](https://www.radix-ui.com/icons) · [Colors](https://www.radix-ui.com/colors)

### Magic UI, BeautifulUI, RareUI and Aceternity

**Magic UI** includes 78 public component documents, one supporting registry item and nine template documents. The inventory checked 177 example files. Three Tweet Card examples depend on external posts and offer source and original links. Three free templates link to their repositories, including the MIT Portfolio’s Next.js source. Pro templates link to official documentation. [Magic UI docs](https://magicui.design/docs)

All 98 Pro sections keep their publisher references and live demo links. Ten Animated Feature Cards run as live studies in the listing. Their details offer archive-authored, downloadable HTML that responds to hover, touch and keyboard offline. The other 88 show saved official preview images. **Load live demo** opens the publisher’s interactive version online. Cards 2 and 3 also include offline recordings of the original hover interaction under **Sources**. Magic UI supplies the original implementation through its paid documentation.

**BeautifulUI** has 21 gallery entries and seven supporting items. Twenty gallery examples run locally. Sidebar Nav uses a separately licensed commercial icon library and offers its source and original page. **RareUI**, now ShitUI, has local demos built from the publisher’s MIT repository for its 19 public component documents and the Liquid Wave Lazy variant. [BeautifulUI](https://www.beautifului.dev/) · [ShitUI](https://shitui.in/) · [Terms](https://shitui.in/terms)

**Aceternity UI** includes 114 free gallery components, 23 paid block categories, 184 blocks, 17 templates and one hook, plus five Pages and 19 Interactions. Its public install index returned HTTP 200 and yielded 322 typed records under 321 names. One name occurs in two types. Eleven blocks whose install IDs differ from their gallery URLs each resolve to one archive entry. Twelve older documentation URLs returned 404, so current gallery routes and registry-only entries are recorded separately. [Registry](https://ui.aceternity.com/registry/registry.json) · [Components](https://ui.aceternity.com/components)

Fourteen blocks have inline, archive-authored studies that run offline. These cover the 11 reconciled blocks and three additional grids. The dot background lets you vary spacing and masking and copy the CSS. Perspective, diagonal and intersection grids also have editable settings and local CSS. The block descriptions and publisher previews are public. Aceternity supplies the original block code through All-Access. The free *3D Animated Pin* has a local perspective study with copyable HTML and a separate link to load the original TSX. Individual files retain their publisher’s access and redistribution terms. [Publisher reference](https://ui.aceternity.com/llms-full.txt) · [Terms](https://ui.aceternity.com/terms)

## Motion and interaction libraries

### Motion

The archive matches 551 gallery and sitemap IDs. There are 256 React, 131 JavaScript and 164 Vue editions. Grouping editions by subject, title and pattern slug yields 318 patterns. Access belongs to the individual edition. There are 184 free editions, 350 Motion+ editions and 17 account demos. A publisher clip plays online on request. [Motion gallery](https://motion.dev/examples) · [Terms](https://motion.dev/terms)

| Runnable material | Editions | What the reader gets |
| --- | ---: | --- |
| Form Archive studies | 475 | 262 independently authored HTML studies. The preview, source reader and download use the same file. **Edit HTML** lets you run and download a revision or return to the original. |
| Publisher development examples | 7 | Runnable examples from Motion’s separate MIT repository. [Pinned development examples](https://github.com/motiondivision/motion/tree/6390e6d2ddde40128258aaa0499587505f008f1e/dev/react/src/examples) |
| Publisher article examples | 43 | With the optional public-source import, these run locally from the publisher’s article code. |
| Another framework’s edition | 26 | With the same import, the detail identifies the framework of the runnable counterpart and retains the selected edition’s own published source for reading and copying. |

Code blocks were found on all 184 free article pages. A fresh checkout links to them online. The optional import makes their code available offline. Archive studies model the visible interaction and can differ in implementation from the publisher’s version. [Import instructions](../README.md#optional-motion-sources)

### Loading, notifications, drawers and numbers

- **loading.dev** includes all 36 loaders in the saved listing and sitemap. Try each loader’s supported size, direction, easing and line-cap settings alongside period, color and playback. Copy the current JSX or inspect the original source. The build uses `loading-dev@0.3.8`. [Loaders](https://loading.dev/) · [Source](https://github.com/jakubkrehel/loading)
- **Sonner, Vaul, cmdk and NumberFlow** have three, one, two and four API entries respectively. Sonner’s 24 homepage behaviors and Vaul’s 13 free code tabs run locally. Vaul’s Dynamic Drawer demo and course open at the publisher. The runnable direction example leaves out an inactive test button and keeps the original file in the reader. [Sonner](https://sonner.emilkowal.ski/) · [Vaul](https://vaul.emilkowal.ski/)
- **cmdk** includes working command menus and dialogs and four publisher showcases. The `useCommandState` detail pairs its short published hook snippet with an independent searchable example. [cmdk](https://github.com/dip/cmdk)
- **NumberFlow** runs all 12 Examples placements and four Grouping placements using the original React, Vue, Svelte or Vanilla components. Vue and Svelte compile their source components. Vanilla uses the original Astro markup and browser scripts. Hero and Suffix follow the publisher’s responsive typography and button layout, with the introduction retained in the source. Suffix keeps its outer frame stable. The Motion badge changes width with its value, as it does upstream. The `useCanAnimate` entry exposes browser motion support while changing a value. [Documentation](https://number-flow.barvian.me/) · [Vanilla examples](https://number-flow.barvian.me/vanilla/examples)

## Palettes, fonts and design guidance

**OKLCH** contains all 16 Radix and 21 Custom scales from OKLCH.fyi. Each mode has 355 steps, for 710 original OKLCH strings. Copy one mode’s CSS or download both. The gamut tool shows the lightness–chroma plane for a chosen hue with sRGB and Display P3 boundaries. The full local palette listing combines these 37 scales, 33 Radix Colors families, 26 shadcn Tailwind families, 194 product palettes and three Studio sets (Pigment, Mineral and Dusk), for 293 palettes. The archive’s tools also generate a 3–16 step scale from a base color or convert color values across a stylesheet. [Publisher generator](https://oklch.fyi/create) · [Bulk converter](https://oklch.fyi/bulk-convert) · [Palettes](https://oklch.fyi/color-palettes)

**UI UX Pro Max** covers all 13 core CSVs and 22 technology-stack CSVs at the pinned revision. Product IDs connect the colors, styles and selection rationale for 194 products. Its 5,379 entries include 89 styles, 1,934 typeface specimens, 74 font pairings, 34 landing patterns, 25 charts, 17 motion rules, 217 design guidelines and 1,278 stack guidelines. Of 1,517 icon entries, 1,512 are Phosphor glyphs in six weights and five are usage guides. Charts use sample data for comparison. [Pinned data](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/8db36338810d0942567b97ce439affd1619fcf31)

The separate public website gallery has 107 CSV rows. Open 39 published demos at their creator’s site, inspect style and classification for the 68 marked unimplemented, and copy role colors locally for the 41 rows that provide them. [Official site](https://www.uupm.cc/)

## Directories, portfolios and guides

- **21st.dev.** Nineteen subjects pair a related local example with the corresponding marketplace category. Four directories open at the publisher. The archive connects its independent shadcn/ui, Astryx, Magic UI and Aceternity inventories to their marketplace library pages. Border Beam and Animated Beam run from Magic UI’s MIT repository and link to their 21st.dev posts. The recorded marketplace terms require written permission for automated collection of structured metadata and previews. Coverage is limited to the directories, links and examples described here. [Directory](https://21st.dev/community/components) · [Terms](https://21st.dev/terms)
- **Jakub Krehel.** Twelve initial work and article records lead to 59 examples within articles, two dated Notes, 17 Skills and 24 Outtrue rules, among other material. Four previously separate demo routes share an entry when they represent the same article or demo. The number of pages outside the public index is unknown. [Creator](https://jakub.kr/) · [Public index](https://jakub.kr/llms.txt)
- **Mobbin.** Six browse entry points, 15 UI element categories and selected screen and flow references. *Accordion Table* has an archive-authored expandable table with HTML. Thirteen entries run related examples inside their detail pages and display code from the credited library. The other nine entries offer publisher references and links for browsing the archive. The full catalog is available at Mobbin. [Mobbin](https://mobbin.com/explore/web)
- **Framer.** The Templates, Components, Plugins and Vectors sections link into the marketplace. The archive lists ten template categories with 40 subcategories, 17 component categories and two sample listings. [Framer](https://www.framer.com/marketplace/)
- **Griffin Wooldridge.** Five case studies, seven concept sites and five public table-of-contents entries from *AI for Designers*. [Portfolio](https://griffinwooldridge.com/design) · [Guide](https://griffinwooldridge.com/ai-for-designers)
- **Granola and Anything.** Granola’s meeting-note templates and recipes, and Anything’s templates and community work, open at the publishers. [Note templates](https://www.granola.ai/updates/upgraded-meeting-note-templates) · [Community showcase](https://www.createanything.com/showcase)
- **pick-ui-library.** The skill contributes 20 library references, four selection steps, three branches, six common mismatches and one creator demonstration. Its pinned MIT text is included. [Original skill](https://github.com/emilkowalski/skills/blob/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/pick-ui-library/SKILL.md)
- **Design guides and video glossaries.** Design guides link to their pinned source files. Each of 24 UI terms and 24 motion terms opens a working specimen in the matching state. [Sources and term mappings](../catalog/sources.json)

**Examples on other sites**, under **Source coverage**, points to three interactions that can be tried at their original sites. Web Awesome’s Split Panel snaps to set positions. Scroll Shadows ties edge shadows to scroll position with CSS. Ark UI’s Tour waits for input before advancing. [Split Panel](https://webawesome.com/docs/components/split-panel/#snapping) · [Scroll Shadows](https://scroll-driven-animations.style/demos/scroll-shadows/css/) · [Tour](https://ark-ui.com/docs/components/tour#wait-for-input)

## What the checks establish

The catalog tests compare source-file associations, export identities and the pinned indexes. For shadcn they check the referenced file paths and export order. For Astryx they check that every registry ID maps to an item or example. Provider records connect IDs, revisions, install details, original URLs, files and examples. Providers that store original text in `vendor/<provider>/files.json` key it by file path. Original files remain available when an adapter handles CSS Modules, RTL, StyleX or JSX expressions from documentation. [Provider data](../catalog/providers/) · [Vendor sources and notices](../vendor/) · [Source indexes](../catalog/upstream-index.json) · [Catalog tests](../tests/catalog.test.mjs)

The offline collection suite mounts 3,758 distinct preview exports. The route audit then checks these overlapping sets through the local detail pages. [Browser checks](../tests/collection-browser.mjs) · [Route audit](../tests/preview-routes.mjs)

| Route set | What the audit checks |
| --- | --- |
| 3,826 runnable catalog selections | The selected provider, module and example resolve and paint content in the detail frame. |
| 551 Motion editions | The title, publisher and free-source links match. The clip waits for a request. Where local code is offered, the download becomes available. Publisher article frames supplied by the optional import also render visible content. |
| 487 standalone HTML study routes | 475 Motion editions, ten Magic UI cards, Mobbin’s Accordion Table and Aceternity’s 3D Animated Pin mount local HTML. The reader’s source matches the runnable file exactly. |
| 19 community subjects | Each 21st.dev subject opens an associated local example from the indicated library without a preview error. |

Separate interaction tests exercise selected controls, downloads, keyboard behavior and layouts. External Storybook and publisher pages need a connection. Archived images retain their source URLs. Remote images outside the snapshot use local substitutes with an explanation. [Media provenance](../vendor/media/index.json)

The Studio checks exercise 33 specimens and 24 glossary presets. They compare all 16 exported roles for each of the 194 product palettes, check six representative routes for horizontal overflow at four viewport widths, and verify the initial controls on all 33 specimen cards at five widths (165 layouts). [Studio browser tests](../tests/browser.mjs)

### Representative preview checks

| Detail | Behavior to preserve |
| --- | --- |
| Base UI Autocomplete and Astryx Base Typeahead | Switching CSS Modules and Tailwind keeps the chosen Autocomplete behavior. The CSS Modules reader exposes the publisher’s stylesheet while the running preview follows the archive theme. The frame expands for results and returns to its resting height. The Typeahead popup opens below the search field on mobile and desktop. Selecting a filter, applying it and pressing Escape preserve the expected focus path. |
| Chart (shadcn/ui) and multi-source Code Block | The interactive chart gives its card enough width to lay out the title, totals and plot. Switching to Mobile renders 30 bars. In Code Block, switching providers updates the URL, selected source and preview together. The example chooser stays open for comparison. |
| Astryx Context Menu Item and Magic UI Blur Fade | **With icons** opens four menu items, including Share. **Text only** opens three. **Replay animation** restarts the one-shot Blur Fade example on demand. |
| Gallery filters | Source and Group options fit inside the viewport and allow room for their labels when open. A thumbnail focusing or scrolling its own content leaves the gallery’s filter and scroll position in place. |

These behaviors are exercised through the gallery and its detail routes. [Specimen fidelity checks](../tests/specimen-fidelity.mjs) · [Collection checks](../tests/collection-browser.mjs)

### Recorded audit of December 1, 2026

These measurements describe the files, previews and publishers available to that audit. They provide a baseline for later collection updates.

| Scope | Evidence recorded |
| --- | --- |
| Local source reader | 2,835 of the 8,170 provider records examined had file pickers. A separate 248 free 7Ovr items also provided files. The two paths resolved 16,845 distinct local files including runnable adaptations, SVG, CSS, guides and notices. |
| Offline examples | 812 provider records linked to examples 3,825 times. Chrome opened the 3,757 distinct previews. Another 121 source-only examples could be read as files. Two that displayed external pages supplied the original link and example file. shadcn Preview and Preview 02 ran in all three implementations. Preview 03 ran in Radix, while its Base UI and React Aria sources contained placeholders. |
| On-demand source | Official docs and registries for 122 free Aceternity entries returned source at 135 distinct URLs. **Load source** fetches these files from the publisher. Pro sources open at the publisher, and independently authored exercises are identified in the detail. [Registry](https://ui.aceternity.com/registry/registry.json) · [Terms](https://ui.aceternity.com/terms) |
| 7Ovr | 243 free blocks, four page templates and one theme offered local files to read and copy. Live previews for 247 screens opened on the publisher’s site. [Public registry](https://7ovr.com/r/index.json) · [License](https://7ovr.com/license) |
| Layout and card previews | At preview widths of 960 and 352 px, respectively 25 and 177 examples had more than 2 px of horizontal scroll, including fixed-width tables and dashboards. The detail reports actual overflow. A separate visual pass compared 486 component posters. Backlight uses its official SVG. Terminal, Streaming Text, Typing Animation and Vapor Smoke Text were captured after lettering became visible. Pixel Image and Agent Screen use local copies of the publisher’s demo images. |

Other checks exercise Base UI Form errors, the shadcn Combobox submission toast, Banner, Carousel, Slider and switching examples. Comparing with the publisher also exposed frame requirements such as a parent with width for Radix Themes’ Color separator. Its Reset Image uses the official photograph locally. [Typeahead menu](https://astryx.atmeta.com/components/BaseTypeahead#example-BaseTypeaheadMenu) · [Base UI Form](https://base-ui.com/react/components/form) · [Radix Separator](https://www.radix-ui.com/themes/docs/components/separator#color) · [Radix Reset](https://www.radix-ui.com/themes/docs/components/reset#image)

The live index comparison reads the shadcn community directory, Astryx registry and Storybook, loading.dev and OKLCH sitemaps, Aceternity install index, UI UX Pro Max web gallery and Motion examples sitemap. It reports additions, removals and connection failures separately. Rebuilding the saved catalog uses checked-in inputs and installed dependencies. Refreshing a publisher revision or the optional Motion source snapshot is a separate operation. [Read-only index checker](../tools/check-collections.py) · [Importers](../tools/importers/) · [Build instructions](../README.md#open-the-archive)
