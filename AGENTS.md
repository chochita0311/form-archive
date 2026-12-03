# Working on Form Archive

Form Archive builds a static gallery that opens from `dist/index.html` on the local filesystem. A catalog entry can contain a publisher implementation, an archive-authored study, a related example from another library, or a link to material at the publisher. Keep those distinctions visible in the preview, source reader and download.

## Find the source of a change

| If the change concerns… | Start here |
| --- | --- |
| A Studio specimen | Find its stable ID in the appropriate family JSON in [catalog](catalog/). Its markup and optional React entry live in [specimens](specimens/). For example, `undo-toast` connects `catalog/patterns.json` with `specimens/undo-toast.html` and `specimens/undo-toast.jsx`. |
| A publisher item, implementation or alias | Trace the entry in [catalog/providers](catalog/providers/) to its upstream ID and original files in [vendor](vendor/). [tools/build-library.mjs](tools/build-library.mjs) groups records and [tools/build-previews.mjs](tools/build-previews.mjs) prepares runnable modules. Use [tools/importers](tools/importers/) for source updates. |
| An independent gallery study | Trace the publisher entry through [buildGalleryStudies](tools/build-library.mjs). Individual studies live in [specimens/gallery](specimens/gallery/). [motion-patterns.json](catalog/motion-patterns.json) maps Motion slugs to families and primitives in [specimens/motion](specimens/motion/). A `studio/<id>` mapping in [reading-sources.json](catalog/reading-sources.json) reuses the Studio specimen. The inline Aceternity block studies use `aceternityBlocks` in the same file and [block-studies.js](web/collection/block-studies.js) with its adjacent CSS. |
| Navigation or presentation | [web/app.js](web/app.js) handles top-level routing, Studio and source notes. [web/collection](web/collection/) owns publisher listings, detail pages and preview frames. The shared shell styles are in [web/library.css](web/library.css). |
| Names, topics, color data or provenance | Use [browse-topics.json](catalog/browse-topics.json) for topic assignments, [display-english.json](catalog/display-english.json) for English display strings, [palettes.json](catalog/palettes.json) for product roles and [palette-names.json](catalog/palette-names.json) for Korean search names. [sources.json](catalog/sources.json) owns Studio attribution and glossary links. [upstream-index.json](catalog/upstream-index.json) stores reference inventories. |

[tools/build.mjs](tools/build.mjs) validates the Studio catalog, builds the standalone examples and calls the collection build. Edit the input and rebuild `dist/`. Preserve stable IDs, existing deep links and applicable publisher notices. When a local demo needs an adapter or a substitute asset, keep the original source accessible and label what the example runs. For a downloadable HTML study, the exported file should reproduce the displayed behavior from disk.

## Verify the affected path

The [README](README.md#open-the-archive) covers installation and opening the build. Use the checks that exercise the change.

- **Catalogs, imports or exports** — `npm test` rebuilds and checks records, files, source associations and standalone exports.
- **Interaction, routing or layout** — `npm run test:browser` rebuilds and exercises Studio and collection flows in offline Chrome. For a detail or frame change, open the actual entry from the gallery and by its deep link. Compare the selected example, displayed source and export. Check a narrow viewport or keyboard interaction when the change affects them. This suite also exercises the inline Aceternity block studies.
- **Preview selection or adapters** — after building, `npm run audit:previews` opens the runnable catalog selections, Motion edition pages, standalone HTML studies and associated community examples.
- **Upstream freshness** — `npm run audit:indexes` compares eight live publisher indexes. Report differences against the pinned inventory with their scope. An online update and an offline rendering regression are different findings.

Browser checks use installed Google Chrome. Set `CHROME_PATH` for a different Chromium executable. The optional Motion article snapshot stays in `vendor/motion/public-source.local.json` and is Git-ignored. Builds without it still include the checked-in studies and publisher links. [Motion import instructions](README.md#optional-motion-sources)

## Keep documentation at its owner

- [README.md](README.md) is the English entry point for opening, browsing and exporting.
- [Collection method](docs/collection-method.md) owns specimen registration, import maintenance, design rationale and integration limits.
- [Collection coverage](docs/coverage.md) owns provider scope, counts, revision boundaries and the limits of verification. Keep historical measurements tied to their audit.
