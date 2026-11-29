// Radix publishes these five complete JSX recipes with documentation highlight markers.
// Keep its original files available alongside the runnable, styled version.
const recipes = {
  "source-create-a-range-4": "Drag either handle to change the lower or upper value. Arrow keys move a focused handle by one.",
  "source-define-step-size-5": "Move the handle to select a value in increments of ten.",
  "source-prevent-thumb-overlap-6": "Move the two handles toward each other. They stay at least one ten-point step apart.",
  "source-vertical-orientation-2": "Drag the handle vertically or use the arrow keys to change its value.",
  "source-decoupling-the-hidden-input-7": "The two handles write their values to separate minimum and maximum form fields."
};
export function sliderRecipes(provider, files, css) {
  const generated = {};
  const folder = "archive/slider";
  const sheet = folder + "/slider.css";
  const slider = provider.records.find(record => record.id === "slider");
  for (const implementation of slider?.implementations || []) {
    for (const example of implementation.examples) {
      if (example.entry || !Object.hasOwn(recipes, example.id)) continue;
      const original = files[example.file];
      if (!original) throw Error("Missing Radix documentation recipe: " + example.file);
      const thumbs = [...original.matchAll(/<Slider\.(?:Thumb|unstable_ThumbTrigger)\b/g)].length;
      let nextThumb = 0;
      const jsx = original.replace(/^import "\.\/styles\.css";\s*/m, "")
        .replace(/__(orientation|step|minStepsBetweenThumbs|\[25, 75\])__/g, "$1")
        .replace(/<Slider\.(Root|Track|Range|Thumb|unstable_ThumbTrigger)\b([^>]*?)(\/?)>/g, (_,part,attributes,end) => {
          const thumb = part === "Thumb" || part === "unstable_ThumbTrigger";
          let props = attributes.trimEnd();
          if (!props.includes("className=")) props += ' className="Slider' + (thumb ? "Thumb" : part) + '"';
          if (thumb) {
            const label = thumbs === 1 ? "Value" : nextThumb === 0 ? "Minimum" : "Maximum";
            nextThumb++;
            if (!props.includes("aria-label=")) props += ' aria-label="' + label + '"';
          }
          return "<Slider." + part + props + (end ? " />" : ">");
        });
      if (jsx.includes("__") || !thumbs) throw Error("Check Radix recipe markup: " + example.file);
      const entry = folder + "/" + example.file.split("/").pop();
      generated[entry] = 'import "./slider.css";\n' + jsx;
      generated[sheet] = css;
      example.entry = entry;
      example.previewFile = entry;
      example.files = [...new Set([sheet, ...(example.files || [])])];
      example.instructions = recipes[example.id];
      example.skin = "slider";
      example.adaptation = "Form Archive styles the documentation snippet and labels its handles. The original JSX is included.";
    }
  }
  return generated;
}

