import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse, compileScript } from "@vue/compiler-sfc";
import { compile as compileSvelte, preprocess } from "svelte/compiler";
import { transform } from "esbuild";

// These three Astro specimens consist of static HTML and a browser script.
// Run that script against its own mounted markup and keep the author's cleanup.
function nativeModule(originals, entry) {
  let source = originals[entry];
  let wrapper;
  if (source.startsWith("---")) {
    const [, template] = source.split(/---\s*\n/).slice(1);
    if (!template?.includes("<Component />")) throw Error("Unknown Astro template: " + entry);
    wrapper = template.trim();
    source = originals[path.posix.join(path.posix.dirname(entry), "Component.astro")];
  }
  const parts = /^([\s\S]+?)<script>\s*([\s\S]+?)\s*<\/script>\s*$/.exec(source);
  const ready = /\n\s*onReady\(\(\) => \{([\s\S]+)\}\)\s*$/.exec(parts?.[2] || "");
  if (!ready) throw Error("Unknown Astro specimen: " + entry);
  const markup = wrapper ? wrapper.replace("<Component />", () => parts[1].trim()) : parts[1].trim();
  const imports = parts[2].slice(0, ready.index).replace(/^\s*import \{ onReady \} from '@\/lib\/dom'\s*$/m, "");
  const setup = ready[1].replace(/document\.getElementById\('([^']+)'\)/g, "host.querySelector('#$1')");
  return imports + "\nexport function mountSample(host) {\n  host.innerHTML = " + JSON.stringify(markup) + ";\n" + setup + "\n}\n";
}

export function frameworkPresentations(provider, originals) {
  const files = {};
  for (const record of provider.records) for (const impl of record.implementations) {
    if (!["vue","svelte","vanilla"].includes(impl.id)) continue;
    for (const example of impl.examples) {
      const dir = path.posix.dirname(example.file);
      const family = path.posix.basename(path.posix.dirname(dir));
      const entry = dir + "/archive-preview.tsx";
      let setup;
      if (impl.id === "vanilla") {
        files[dir + "/native.ts"] = nativeModule(originals, example.file);
        setup = 'import { mountSample } from "./native";';
        example.files = [...new Set([...example.files, dir + "/native.ts"])];
      } else if (impl.id === "vue") {
        setup = 'import Component from "./index.vue";\nimport { createApp } from "vue";\nfunction mountSample(host) {\n  const app = createApp(Component);\n  app.mount(host);\n  return () => app.unmount();\n}';
      } else {
        setup = 'import Component from "./index.svelte";\nimport { mount, unmount } from "svelte";\nfunction mountSample(target) {\n  const instance = mount(Component, {target});\n  return () => unmount(instance);\n}';
      }
      const grouped = family === "_Group", timed = family === "_Activity" || family === "_Countdown";
      const storePath = path.posix.join(dir, "../stores.ts");
      if (timed || grouped) example.files = [...new Set([...example.files, storePath, "site/src/lib/stores.ts"])];
      files[entry] = [
        'import { useLayoutEffect, useRef } from "react";', setup,
        ...(timed ? ['import { $inView } from "../stores";'] : []),
        ...(grouped ? ['import { $number, $diff } from "../stores";'] : []),
        'export default function Preview() {',
        '  const ref = useRef(null);',
        '  useLayoutEffect(() => {',
        '    const host = ref.current;',
        '    const cleanup = mountSample(host);',
        ...(timed ? [
          '    const observer = new IntersectionObserver(([entry]) => $inView.set(entry.isIntersecting));',
          '    observer.observe(host);',
          '    return () => { observer.disconnect(); $inView.set(false); cleanup(); };'
        ] : ['    return cleanup;']),
        '  }, []);',
        ...(grouped ? ['  return <button className="flow-cycle" type="button" aria-label="Change value" onClick={() => { $number.cycle(); $diff.cycle(); }}><span ref={ref} /></button>;']
          : ['  return <div className="flow-' + family.slice(1).toLowerCase() + '" ref={ref} />;']),
        '}',''
      ].join("\n");
      example.entry = example.previewFile = entry;
      example.displayFile = example.files.find(f => /\/Component\.(?:vue|svelte|astro)$/.test(f)) || example.file;
    }
  }
  return files;
}

async function svelteModule(source, filename) {
  const {code} = await preprocess(source, {async script({content,attributes}) {
    if (attributes.lang !== "ts") return;
    return transform(content, {loader:"ts", target:"esnext", tsconfigRaw:{compilerOptions:{verbatimModuleSyntax:true}}});
  }}, {filename});
  return compileSvelte(code, {filename, generate:"client", css:"injected", dev:false}).js.code;
}

export function numberFlowCompiler(source) {
  return {name:"number-flow-frameworks", setup(build) {
    build.onLoad({filter:/\.vue$/, namespace:"number-flow"}, ({path:filename}) => {
      const parsed = parse(source[filename], {filename});
      if (parsed.errors.length) throw parsed.errors[0];
      const script = compileScript(parsed.descriptor, {id:filename, inlineTemplate:true});
      return {contents:script.content, loader:"ts", resolveDir:build.initialOptions.absWorkingDir};
    });
    build.onLoad({filter:/\.svelte$/, namespace:"number-flow"}, async ({path:filename}) => {
      // The public icon barrel also exports several thousand unused Svelte files.
      const input = source[filename].replace(/import \{ ([\w, ]+) \} from 'lucide-svelte'/g, (_, names) =>
        names.split(", ").map(name => {
          const slug = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
          return 'import ' + name + ' from "lucide-svelte/icons/' + slug + '";';
        }).join("\n"));
      return {contents:await svelteModule(input, filename), loader:"js", resolveDir:build.initialOptions.absWorkingDir};
    });
    build.onLoad({filter:/\.svelte$/, namespace:"file"}, async ({path:filename}) => ({
      contents:await svelteModule(await readFile(filename, "utf8"), filename), loader:"js", resolveDir:path.dirname(filename)
    }));
  }};
}
