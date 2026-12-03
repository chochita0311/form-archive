# Form Archive

Form Archive is a local gallery of interface design. Try a switch from several component libraries, compare how two easing curves travel the same distance, or take a color scale into your own project. Each entry keeps its examples and sources together.

## Open the archive

Use Node.js 22 or later. From the repository root, install the pinned dependencies and build the gallery.

```sh
npm ci --legacy-peer-deps
npm run build
```

Open `dist/index.html` in a browser. On macOS, run `open dist/index.html`. The gallery runs directly from disk with local fonts and bundled libraries. To move it, copy the whole `dist/` folder. An individual Studio specimen in `dist/examples/` can travel as a single HTML file.

The theme follows your system until you choose light or dark in the header. The browser remembers that choice. Select the bookmark beside an item to find it again under **Saved** in the same browser.

## Browse and compare

- **Components.** Start with **Browse by category** and use its **Source** filter where available. **Browse by source** opens one publisher’s collection across categories. **Preview** shows runnable entries first. A card opens the implementation and example it displays. Use **Pause previews** to hold the gallery still. With reduced motion enabled, cards that have a captured preview start on that image. **List** lets you look up an item by name.
- **Variants.** When a detail has **All examples**, leave it open and switch between sources or examples to compare the preview and source in place. Press Escape to close the chooser and return focus to **All examples**. Base UI’s Autocomplete keeps the selected behavior when you switch between CSS Modules and Tailwind. On supported previews, **Edit preview CSS** lets you try a change and copy it.
- **Motion.** Compare JavaScript, React and Vue editions of a pattern. Try *Add to basket* or *Image reveal slider* in the gallery. On a Form Archive study, **Edit HTML** runs your changes and lets you download the file you just tried. Original code, the framework of the running example, and the publisher’s optional online clip are identified on the detail page.
- **Color and typography.** Search palettes by English or Korean use case or by color value. Click a swatch to copy it, or open its name for the scale. Palette mode is independent of the site theme. Product palettes show five roles in the listing and export all 16 in detail. Under **Palette tools**, make a 3–16 step OKLCH scale from a base color or use **Convert CSS** to convert HEX and color functions in a stylesheet to OKLCH or sRGB HEX. Both tools run locally. Typeface entries show the actual face, and icon entries offer SVGs in the weights available from the source.
- **Topics and guides.** Find components by function, icons by subject, and guides by technology stack. In **Source notes**, choose **Video glossary** to go from a term to its working example. *Drawer* opens the right-hand panel and *3D Tilt* opens the tilt setting.

**Source coverage** explains what you can run, read or open at the publisher. Some entries lead to a source file or an external collection. Others include an independent example you can edit, such as Form Archive’s studies of ten Magic UI Animated Feature Cards. The source-by-source inventory explains how entries, files and examples are counted. [Collection coverage](docs/coverage.md)

### Optional Motion sources

The default build includes Form Archive’s Motion studies and links to the publisher. To read the source from all 184 free Motion article editions offline, run the importer once with Python 3 and an internet connection, then rebuild.

```sh
python3 tools/importers/motion_public_source.py
npm run build
```

The importer writes a local, Git-ignored snapshot. With it, the build also runs 43 publisher examples and uses those for 26 editions of the same patterns in another framework. Each edition keeps its own source in the reader.

## Take a Studio specimen into a project

Open **Studio** for 33 standalone specimens. Search by name, purpose, tag, library or glossary term in English or Korean. **Preview** groups examples by family, and **List** includes every specimen. The same sections and saved items are available from the mobile navigation.

1. **Try the behavior.** In *Easing curves*, keep the distance fixed and change the curve or duration (180, 320 or 850 ms). In *Undo toast*, archive a note, undo it from the toast, or restore it from the page after the toast disappears.
2. **Inspect it.** In **Anatomy**, select a part to outline its actual DOM element. Open a dialog first to inspect its panel. Specimens that expose CSS values let you copy the current color, spacing, type or easing settings.
3. **Take the piece you need.** **Code and export** offers the displayed snippet, complete HTML and an iframe embed. The standalone file includes its initial state and controls. The iframe embed isolates its styles and state from the host page. To change it first, open **Edit specimen markup**, select **Run changes**, then **Download edited HTML**. For React, take the JSX, styles and listed package versions together. In *Undo toast*, several `ArchiveNote` instances share one `Toaster` at the app root. The **Source** tab identifies the implementation and its references.

## Verify a build

```sh
npm test
npm run test:browser
npm run audit:previews
```

The first two commands build the archive automatically. The browser suite exercises offline behavior, keyboard navigation, downloads and responsive layouts. The preview audit uses the existing build and opens each runnable catalog selection on its detail page. Both browser checks use local Google Chrome, or a Chromium executable supplied through `CHROME_PATH`. To compare the stored inventory with eight live publisher indexes, run `npm run audit:indexes` with Python 3 and network access.

For file ownership and test selection, see [AGENTS.md](AGENTS.md). To add a specimen, refresh an import or capture component posters, follow the [collection method](docs/collection-method.md).
