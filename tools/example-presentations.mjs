// The publisher pages compose these small React examples inside Astro or test fixtures.
// Provide the missing page behavior in viewable files alongside the pinned originals.
export function numberFlowPresentations(provider, originals) {
  const generated = {};
  for (const row of provider.records) {
    for (const example of row.implementations.find(impl => impl.id === "original")?.examples || []) {
      if (row.id === "number-flow" && example.id === "hero") {
        // The publisher supplies this link from its page. Put it outside the offline iframe.
        const original = originals[example.file];
        const link = /\s*<a href=\{sandbox\}[^>]*>[\s\S]*?<\/a>/;
        const tagline = /\s*<p\b[^>]*>\s*An animated number component\.[\s\S]*?<\/p>/;
        if (!link.test(original) || !tagline.test(original)) throw Error("Check the supporting copy in the NumberFlow hero");
        const file = example.file.replace("_Hero.tsx", "archive-hero.tsx");
        generated[file] = original.replace(link, "").replace(tagline, "");
        example.entry = example.previewFile = file;
        example.displayFile = example.file;
        example.sandboxUrl = "https://codesandbox.io/p/sandbox/r47dcw";
        example.adaptation = "The preview keeps the original numbers, formats and Shuffle control. The publisher’s full hero is available in the source.";
        continue;
      }
      if (row.id === "number-flow" && example.id === "suffix") {
        const original = originals[example.file];
        const number = /<NumberFlow\s[\s\S]*?\/>/;
        if (!number.test(original)) throw Error("Check the NumberFlow suffix markup");
        const file = example.file.replace("Suffix.tsx", "archive-suffix.tsx");
        generated[file] = original.replace(number, value => '<button type="button" aria-label="Change price">' + value + '</button>');
        example.entry = example.previewFile = file;
        example.displayFile = example.file;
        example.adaptation = "The pricing sample also accepts Enter and Space.";
        continue;
      }
      const match = example.entry?.match(/^(.*\/(_Motion|_Group|_Activity|_Countdown))\/react\/index\.tsx$/);
      if (!match) continue;
      const [, folder, family] = match;
      const hook = row.id === "use-can-animate";
      const file = folder + (hook ? "/archive-hook.tsx" : "/archive-preview.tsx");
      if (family === "_Motion" || family === "_Group") {
        const motion = family === "_Motion";
        generated[file] = [
          'import Example from "./react/index";',
          motion ? 'import { $value } from "./stores";' : 'import { $number, $diff } from "./stores";',
          ...(hook ? ['import { useCanAnimate } from "@number-flow/react";'] : []),
          '',
          'export default function Preview() {',
          ...(hook ? ['  const canAnimate = useCanAnimate();'] : []),
          '  function changeValue() {',
          ...(motion ? ['    $value.cycle();'] : ['    $number.cycle();','    $diff.cycle();']),
          '  }',
          '  return (',
          '    <div className="flow-sample">',
          '      <button className="flow-cycle" type="button" aria-label="Change value" title="Change value" onClick={changeValue}><Example /></button>',
          ...(hook ? ['      <output><code>useCanAnimate()</code> {String(canAnimate)}</output>'] : []),
          '    </div>',
          '  );',
          '}',
          ''
        ].join("\n");
        example.adaptation = "The preview cycles the publisher’s sample values with a keyboard-accessible button.";
      } else {
        generated[file] = `import { useEffect, useRef } from "react";
import Example from "./react/index";
import { $inView } from "./stores";

export default function Preview() {
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => $inView.set(entry.isIntersecting));
    observer.observe(region.current!);
    return () => {
      observer.disconnect();
      $inView.set(false);
    };
  }, []);
  return <div className="flow-${family.slice(1).toLowerCase()}" ref={region}><Example /></div>;
}
`;
        example.adaptation = "The preview starts and stops the publisher’s timer when the example enters or leaves view.";
      }
      example.entry = example.previewFile = file;
      example.displayFile = example.files.find(path=>path.endsWith("/react/Component.tsx")) || example.file;
    }
  }
  return generated;
}

// These documentation recipes include their own state and content. The CSS
// and icon imports live in the publisher's separate demonstration files.
export function radixChoiceRecipes(provider, originals) {
  const generated = {};
  for (const [id, recipe] of [["tabs","source-vertical-2"],["toggle-group","source-ensuring-there-is-always-a-value-2"]]) {
    const example = provider.records.find(row => row.id === id).implementations
      .flatMap(impl => impl.examples).find(item => item.id === recipe);
    const sheet = "components/demos/" + id + "/css/styles.css";
    let jsx = originals[example.file];
    if (!jsx || !originals[sheet]) throw Error("Missing recipe for " + id);
    const folder = "archive/" + id;
    let imports = 'import "../../' + sheet + '";\n';
    if (id === "tabs") {
      jsx = jsx.replace("__orientation__", "orientation").replace(/<Tabs\.(Root|List|Trigger|Content)\b/g,
        (_, part) => '<Tabs.' + part + ' className="Tabs' + part + '"');
      generated[folder + "/vertical.css"] = [
        '.TabsRoot[data-orientation="vertical"] {flex-direction:row;max-width:100%}',
        '.TabsList[data-orientation="vertical"] {flex-direction:column;border:0;border-right:1px solid var(--mauve-6)}',
        '.TabsTrigger[data-orientation="vertical"] {flex:none;border-radius:0}',
        '.TabsTrigger[data-orientation="vertical"][data-state="active"] {box-shadow:inset -2px 0 currentColor}',
        '.TabsContent {min-width:0;display:grid;align-items:center}'
      ].join("\n");
      imports += 'import "./vertical.css";\n';
      example.files = [...new Set([sheet,folder + "/vertical.css",...(example.files || [])])];
    } else {
      imports += 'import { TextAlignLeftIcon, TextAlignCenterIcon, TextAlignRightIcon } from "@radix-ui/react-icons";\n';
      jsx = jsx.replace("<ToggleGroup.Root", '<ToggleGroup.Root className="ToggleGroup" aria-label="Text alignment"')
        .replace(/<ToggleGroup.Item value="(left|center|right)"/g, (_, side) =>
          '<ToggleGroup.Item className="ToggleGroupItem" aria-label="Align ' + side + '" value="' + side + '"');
      example.files = [...new Set([sheet,...(example.files || [])])];
    }
    example.entry = example.previewFile = folder + "/preview.jsx";
    generated[example.entry] = imports + jsx;
    example.adaptation = "The documentation example uses the publisher’s demo styles. Both the original snippet and the preview files are included.";
  }
  return generated;
}

export function vaulPresentations(provider, files) {
  const generated = {};
  const drawer = provider.records.find(row => row.id === "drawer");
  for (const example of drawer.implementations.find(impl => impl.id === "original").examples) {
    if (!["different-directions", "default-open", "controlled", "without-scaled-background"].includes(example.id)) continue;
    const original = files[example.file];
    // Each Drawer.Root in the test page demonstrates a distinct way to own the open state.
    let changed = 0;
    const source = original.replace(/<Drawer\.Root\b[\s\S]*?<\/Drawer\.Root>/g, root => {
      const plain = /<button data-testid="controlled-close"[^\n]*\n\s*Close\s*<\/button>/;
      if (!plain.test(root)) return root;
      const primitive = /<Drawer\.Close data-testid="drawer-close">Close<\/Drawer\.Close>/;
      if (!primitive.test(root)) return root;
      changed++;
      if (root.includes("<Drawer.Root open={open}>")) return root.replace(primitive, "");
      if (!root.match(plain)[0].includes("onClick")) return root.replace(plain, "");
      return root.replace(plain, button => {
        const action = root.includes("open={fullyControlled}") ? button.replace("setOpen(false)", "setFullyControlled(false)") : button;
        return action.replace(/\n(\s*)Close\s*<\/button>/, "\n$1Close via state\n            </button>");
      });
    });
    if (!changed) throw Error("Check the close controls in the Vaul fixture "+example.file);
    const file = "archive/vaul/" + example.id + ".tsx";
    generated[file] = source;
    example.entry = example.previewFile = file;
    example.adaptation = ["controlled", "without-scaled-background"].includes(example.id)
      ? "The preview distinguishes the drawer’s close action from closing through React state. The original test page is included."
      : "The preview keeps the working close action from the original test page, included in Source code.";
  }
  return generated;
}
