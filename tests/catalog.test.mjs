import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const root = new URL("../", import.meta.url);
const read = file => readFile(new URL(file, root), "utf8");
const json = async file => JSON.parse(await read(file));
const families = await json("catalog/families.json");
const sources = await json("catalog/sources.json");
const records = (await Promise.all(families.map(f => json("catalog/" + f.id + ".json")))).flat();
const byId = new Map(records.map(item => [item.id, item]));
const files = await readdir(new URL("specimens/", root));
const privateSourceDetail = /~\/|\/(?:Users|home)\/[^/]+\/|[a-z]:\\Users\\|[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i;

test("each standalone specimen belongs to one searchable record", () => {
  const html = files.filter(file => file.endsWith(".html")).map(file => file.slice(0, -5));
  assert.equal(records.length, byId.size);
  assert.deepEqual(html.sort(), [...byId.keys()].sort());
  for (const item of records) {
    assert.ok(item.parts.length >= 2 && item.states.length > 0);
    for (const id of item.related) assert.ok(byId.has(id) && id !== item.id);
    for (const id of item.sources) assert.ok(sources.some(s => s.id === id));
  }
});

test("both glossaries publish attribution and 24 named terms connected to working examples", () => {
  for (const id of ["video-ui","video-motion"]) {
    const video = sources.find(s => s.id === id);
    assert.deepEqual(Object.keys(video).sort(), ["author", "id", "kind", "name", "note", "terms"]);
    assert.ok(video.author);
    assert.doesNotMatch(JSON.stringify(video),privateSourceDetail);
    assert.equal(video.terms.length, 24);
    assert.equal(new Set(video.terms.map(([term]) => term)).size, 24);
    for (const [term, target] of video.terms) assert.ok(byId.has(target), term);
  }
});

test("copy, download, and preview have the same underlying document", async () => {
  for (const item of records) {
    const window = { formArchiveCode: {} };
    runInNewContext(await read("dist/code/" + item.id + ".js"), {window});
    const code = window.formArchiveCode[item.id];
    assert.equal(code.html, await read("dist/examples/" + item.id + ".html"));
    const source = await read("specimens/" + item.id + ".html");
    if (item.id === "role-palette") {
      assert.equal(code.markup.replace(/<script type="application\/json" id="role-palettes">[\s\S]*?<\/script>/, "<!-- @form-archive/role-palettes -->"),source);
    } else assert.equal(code.markup,source);
    assert.ok(code.html.includes(code.markup));
    if (item.packages) {
      assert.equal(code.jsx, await read("specimens/" + item.id + ".jsx"));
      assert.ok(code.html.includes('id="third-party-notices"'));
      assert.match(code.html, /Permission is hereby granted/);
    }
  }
});

test("version pins and provenance locators survive the build", async () => {
  const pkg = await json("package.json");
  const window = {};
  runInNewContext(await read("dist/catalog.js"), {window});
  for (const item of window.formArchiveCatalog.specimens.filter(s => s.packages)) {
    for (const name of ["react","react-dom",...item.packages]) assert.ok(item.install.includes(name + "@" + pkg.dependencies[name]));
  }
  for (const source of sources.filter(s => s.repo)) {
    assert.match(source.rev, /^[a-f0-9]{40}$/);
    assert.ok(source.permalink.includes(source.rev) && source.permalink.endsWith(source.file));
  }
});

test("published palette values, role order and translations cover every catalog entry",async () => {
  const window = {};
  runInNewContext(await read("dist/catalog.js"),{window});
  const {palettes,rolePalettes} = window.formArchiveCatalog;
  const upstream = await json("catalog/palettes.json");
  const names = await json("catalog/palette-names.json");
  assert.equal(palettes.length,3); assert.equal(rolePalettes.sets.length,194);
  assert.equal(rolePalettes.roles.length,16);
  assert.deepEqual(upstream.roles,[...rolePalettes.roles]);
  for (const [i,p] of rolePalettes.sets.entries()) {
    assert.equal(p.id,upstream.sets[i].id); assert.deepEqual([...p.values],upstream.sets[i].values);
    assert.equal(p.ko,names[p.id]);
    assert.equal(p.values.length,rolePalettes.roles.length);
  }
  assert.equal(rolePalettes.sets.find(p => p.id === "uupm-91").values[rolePalettes.roles.indexOf("border")],"rgba(255,255,255,0.08)");
});


test("imports preserve the published inventories and keep each provider implementation discoverable",async()=>{
  const [shadcn,astryx,loading,oklch,uupm]=await Promise.all(["shadcn","astryx","loading","oklch","uupm"].map(n=>json("catalog/providers/"+n+".json")));
  const upstream=await json("catalog/upstream-index.json");
  assert.deepEqual(uupm.inventory,upstream.uupm.tables);
  for(const [set,expected] of [[loading,upstream.loading.ids],[{records:oklch.records.filter(r=>r.kind==="palette")},upstream.oklch.ids]])assert.deepEqual(set.records.map(r=>r.id).sort(),expected.slice().sort());
  for(const key of upstream.shadcn.index)assert.ok(shadcn.records.some(r=>r.id===key),key);
  const actualDocs={};for(const r of shadcn.records)for(const imp of r.implementations)if(imp.docs && r.group!=="AI Elements")actualDocs[r.id+"/"+imp.id]=imp.examples.filter(e=>e.direction).map(e=>[e.entry,e.export]);
  assert.deepEqual(actualDocs,upstream.shadcn.docs);
  const manifestIds=new Set(astryx.records.flatMap(r=>[...(r.registry?[r.registry]:[]),...r.implementations.flatMap(i=>i.examples.map(e=>e.id).filter(id=>/^(example|showcase)-/.test(id)))]));
  assert.deepEqual([...manifestIds].sort(),Object.keys(upstream.astryx.items).sort());
  assert.equal(shadcn.coverage.defaultIndexFamilies,66);
  assert.equal(shadcn.coverage.allVariantCatalogFamilies,67);
  const docs=shadcn.records.filter(r=>r.group!=="AI Elements").flatMap(r=>r.implementations).filter(i=>i.docs);
  const aiDocs={};
  for(const r of shadcn.records.filter(r=>r.group==="AI Elements"))for(const impl of r.implementations)aiDocs[r.id+"/"+impl.id]=impl.examples.map(e=>[e.entry,e.export]);
  assert.deepEqual(aiDocs,upstream.shadcn.aiDocs);
  assert.equal(Object.keys(aiDocs).length,63);assert.equal(Object.values(aiDocs).flat().length,96);
  assert.deepEqual(shadcn.records.filter(r=>r.kind==="chart").map(r=>r.id).sort(),[...upstream.shadcn.chartGallery,...upstream.shadcn.chartRegistryOnly].sort());
  assert.equal(docs.length,198);
  assert.equal(docs.flatMap(i=>i.examples.filter(e=>e.direction)).length,1497);
  assert.equal(astryx.coverage.sidebar.length,282);assert.equal(astryx.coverage.registryItems.length,1023);
  const variants=astryx.records.flatMap(r=>r.implementations[0].examples);
  const publicExamples=new Set(variants.filter(e=>/^(example|showcase)-/.test(e.id)).map(e=>e.id));
  assert.equal(publicExamples.size,684);
  assert.equal((await json("vendor/astryx/stories.json")).length,3292);
  assert.equal(loading.records.length,36);const scales=oklch.records.filter(r=>r.kind==="palette");assert.equal(scales.length,37);
  assert.equal(oklch.records.find(r=>r.id==="gamut-visualizer").specimen,"oklch-gamut");
  for(const mode of ["light","dark"])assert.equal(scales.reduce((sum,r)=>sum+r[mode].length,0),355);
  assert.equal(Object.keys(uupm.inventory).length,35);
  assert.equal(uupm.records.filter(r=>!["사이트 데모","갤러리 데이터 · 미구현"].includes(r.group)).length,5379);
  assert.equal(uupm.records.filter(r=>r.group==="사이트 데모").length,39);
  assert.equal(uupm.records.filter(r=>r.group==="갤러리 데이터 · 미구현").length,68);
  const fonts=await json("vendor/uupm/fonts.json");assert.equal(Object.keys(fonts).length,1934);
  const indexWindow={};runInNewContext(await read("dist/library/index.js"),{window:indexWindow});const index=indexWindow.FAIndex;
  const button=index.list.find(r=>r.id==="component-button");
  assert.ok(["shadcn","astryx","base-ui","radix-themes"].every(p=>button.providers.includes(p)));
  const allRefs=index.list.flatMap(r=>r.refs.map(f=>f.p+"/"+f.id));
  assert.equal(new Set(allRefs).size,allRefs.length);
  for(const [p,meta] of Object.entries(index.providers)){
    const {records}=await json("catalog/providers/"+p+".json");
    assert.equal(meta.count,records.length,p);
    assert.equal(records.length,allRefs.filter(s=>s.startsWith(p+"/")).length,p);
    if(!records.some(r=>r.implementations?.some(i=>i.files?.length||i.examples?.some(e=>e.file))))continue;
    const files=await json("vendor/"+p+"/files.json");
    for(const r of records)for(const i of r.implementations||[])for(const file of [...(i.files||[]),...i.examples.flatMap(e=>[e.file,e.entry].filter(Boolean))])assert.ok(Object.hasOwn(files,file),p+"/"+r.id+"/"+file);
  }
});

test("source coverage links to public references and working examples", async () => {
  const audit=await json("catalog/requested-links.json");
  const window={};
  runInNewContext(await read("dist/catalog.js"),{window});
  const displayed=JSON.parse(JSON.stringify(window.formArchiveCatalog.requestedLinks));
  assert.equal(displayed.date,audit.date);
  assert.equal(displayed.entries.length,audit.entries.length);
  displayed.entries.forEach((row,i)=>{
    const original=audit.entries[i];
    assert.deepEqual(Object.keys(original).sort(),["local","refs","scope","status","title"]);
    assert.deepEqual(Object.keys(row).sort(),["local","refs","scope","status","statusKey","title"]);
    assert.doesNotMatch(JSON.stringify(original),privateSourceDetail);
    assert.doesNotMatch(JSON.stringify(row),privateSourceDetail);
    assert.equal(row.statusKey,original.status);
    for(const key of ["refs","local"])assert.deepEqual(row[key].map(ref=>ref[1]),original[key].map(ref=>ref[1]));
    for(const value of [row.title,row.status,row.scope,...row.refs.map(ref=>ref[0]),...row.local.map(ref=>ref[0])])assert.doesNotMatch(value,/[가-힣]/);
  });
  runInNewContext(await read("dist/library/index.js"),{window});
  const {providers,list}=window.FAIndex, units=new Map(list.map(item=>[item.id,item]));
  const expected=["Astryx","Jakub Krehel","OKLCH Gamut Visualizer","OKLCH Color Palettes","loading.dev","shadcn/ui","Base UI","Radix UI","Sonner","Vaul","cmdk","NumberFlow","Emil Kowalski · pick-ui-library","Beautiful UI","RareUI → ShitUI","Magic UI","Aceternity UI","21st.dev","UI UX Pro Max","Griffin · AI for Designers","Griffin Wooldridge","Mobbin","Framer","Granola","Anything","디자인 가이드와 참고 저장소","UI 용어집","모션 용어집"];
  assert.deepEqual(audit.entries.map(r=>r.title),expected);
  for(const row of audit.entries){
    assert.ok((row.local.length || row.refs.length) && row.scope && row.status,row.title);
    for(const [,href] of row.refs){
      const url=new URL(href);
      assert.equal(url.protocol,"https:",href);
      assert.doesNotMatch(url.pathname,/\/referral\//i);
      assert.ok(![...url.searchParams.keys()].some(key=>/^(utm_|ref$|affiliate$)/i.test(key)),href);
    }
    for(const [,link] of row.local){
      assert.match(link,/^#\//);
      const {pathname,searchParams}=new URL(link.slice(1),"https://archive.local");
      const [view,id]=pathname.slice(1).split("/");
      assert.ok(["asset","s","browse","palettes","source","sources","stories"].includes(view),link);
      if (view==="asset"){
        assert.ok(units.has(id),link);
        if (searchParams.has("impl")){
          const [p,impl]=searchParams.get("impl").split("/");
          const ref=units.get(id).refs.find(r=>r.p===p);
          assert.ok(ref,link);const source=await json("catalog/providers/"+p+".json");
          assert.ok(source.records.find(r=>r.id===ref.id)?.implementations.some(i=>i.id===impl),link);
        }
      }
      if (view==="s")assert.ok(byId.has(id),link);
      if (view==="source")assert.ok(sources.some(r=>r.id===id),link);
      if (view==="browse" && searchParams.has("from")){
        const p=searchParams.get("from");
        assert.ok(providers[p],link);
        if(searchParams.has("group"))assert.ok(list.some(r=>r.refs.some(f=>f.p===p&&f.group===searchParams.get("group"))),link);
      }
      if(view==="palettes")assert.ok(["shadcn","oklch","radix"].includes(searchParams.get("source")),link);
    }
  }
});

test("Radix Icons and Colors retain each installed export and both gamut encodings", async () => {
  const {createRequire}=await import("node:module");
  const require=createRequire(import.meta.url),colors=require("@radix-ui/colors"), icons=require("@radix-ui/react-icons");
  const iconRows=(await json("catalog/providers/radix-icons.json")).records;
  assert.deepEqual(iconRows.map(r=>r.alias).sort(),Object.keys(icons).sort());
  for(const row of iconRows)assert.match(await read("dist/library/radix-icons/"+row.id+".svg"),/<svg[^>]*viewBox="0 0 15 15"/);
  const rows=(await json("catalog/providers/radix-colors.json")).records;
  const seen=new Set();
  for(const row of rows)for(const v of row.variants){
    const suffix=(v.id.startsWith("p3")?"P3":"")+(v.id.endsWith("alpha")?"A":"");
    assert.equal(v.variables.length,12);
    for(const mode of ["light","dark"]){
      const key=row.id+(mode==="dark"&&!row.sharedModes?"Dark":"")+suffix;
      assert.deepEqual(v[mode],Object.values(colors[key]),key);seen.add(key);
    }
  }
  assert.deepEqual([...seen].sort(),Object.keys(colors).sort());
  assert.equal([...seen].reduce((n,key)=>n+Object.keys(colors[key]).length,0),3024);
});

test("extended public indexes retain named placements, source identity and upstream access distinctions", async () => {
  const {createHash}=await import("node:crypto");
  const sha=value=>createHash("sha256").update(value).digest("hex");
  const digest=rows=>sha(rows.sort().join("\n")+"\n");
  const baseline=await json("catalog/upstream-index.json");
  const shadcn=(await json("catalog/providers/shadcn.json")).records;
  const files=await json("vendor/shadcn/files.json"),scopes=baseline.shadcn;
  const legacy=shadcn.filter(r=>r.kind==="block"&&r.implementations?.some(i=>i.id==="new-york-v4"));
  assert.equal(legacy.length,27);
  for(const row of legacy){
    const demo=row.implementations.find(i=>i.id==="new-york-v4").examples[0];
    assert.equal(demo.entry,scopes.legacyBlocks[row.id]);assert.equal(sha(files[demo.entry]),scopes.legacySourceSha256[row.id]);
  }
  for(const [name,item] of Object.entries(scopes.typeset)){
    const row=shadcn.find(r=>r.id==="typeset-"+name),ex=row.implementations[0].examples[0];
    assert.equal(row.group==="Typeset",item.public);assert.equal(sha(files[ex.file]),item.sha256);
  }
  const scales=shadcn.filter(row=>row.group==="Tailwind Colors");assert.equal(scales.length,26);
  for(const r of scales){
    const vars=scopes.tailwindColors[r.id.slice(6)].map(k=>"--color-"+k);
    assert.deepEqual(r.steps,[50,100,200,300,400,500,600,700,800,900,950]);
    assert.deepEqual(r.variants.map(v=>v.id),["hex","rgb","hsl","oklch"]);
    for(const v of r.variants){assert.deepEqual(v.variables,vars);assert.equal(v.light.length,11);}
  }
  const presets=Object.assign({},...Object.values(scopes.createPresets));
  for(const [id,url] of Object.entries(presets))assert.equal(shadcn.find(r=>r.id==="preset-"+id)?.url,url);
  const directory=shadcn.filter(r=>r.group==="Registry Directory");assert.equal(directory.length,613);
  assert.equal(digest(directory.map(r=>[r.title,r.url,r.fields["설치 URL 형식"]].join("\t"))),scopes.directory.identitySha256);
  const stories=await json("vendor/astryx/stories.json");assert.equal(digest(stories.map(x=>x.id)),baseline.astryx.storyIndex.identitySha256);
  const registry=(await json("catalog/providers/aceternity-ui.json")).records.flatMap(r=>r.registryEntries||[]);
  assert.equal(registry.length,322);assert.equal(new Set(registry.map(x=>x.id)).size,321);
  assert.equal(digest(registry.map(x=>x.type+"\t"+x.id)),baseline.aceternity.identitySha256);
  for(const [p,num] of [["sonner",24],["vaul",13],["cmdk",4]]){
    const records=(await json("catalog/providers/"+p+".json")).records;
    const examples=records.flatMap(r=>r.implementations.filter(i=>i.id==="website").flatMap(i=>i.examples));
    assert.equal(new Set(examples.map(e=>e.id)).size,num);assert.ok(examples.every(e=>e.entry));
  }
  const numberFlow=(await json("catalog/providers/number-flow.json")).records;
  const other=numberFlow.flatMap(r=>r.implementations.filter(i=>["vue","svelte","vanilla"].includes(i.id)).flatMap(i=>i.examples));
  assert.equal(other.length,11);assert.ok(other.every(e=>e.file&&!e.entry));
});

test("all browse topics and recorded source previews ship with the normal offline build", async () => {
  const window = {};
  runInNewContext(await read("dist/library/index.js"), {window});
  const {list, topics} = window.FAIndex;
  for (const [family, size] of [["component",508], ["icon",1835], ["guide",1570]]) {
    const rows = list.filter(row => row.kind === family || (family === "guide" && row.kind === "stack"));
    assert.equal(rows.length, size);
    assert.ok(rows.every(row => topics.routes[family].includes(row.topic)), family);
    assert.equal(rows.filter(row => row.topic.startsWith("other-")).length, 0);
  }
  const reading = await json("catalog/reading-sources.json");
  const items = reading.registries["directory-7ovr"].items;
  const media = [...Object.values(reading.magicSections), ...items];
  assert.equal(items.length, 248);
  assert.equal(new Set(items.map(item=>item.id)).size, items.length);
  assert.equal(Object.keys(reading.magicSections).length, 98);
  assert.equal(Object.keys(reading.guideNotes).length, 41);
  assert.equal(Object.keys(reading.landingPurposes).length, 34);
  const paths = media.flatMap(item => [item.poster, item.recording].filter(Boolean));
  assert.equal(paths.length, 346);
  for (const file of paths) {
    const source = await readFile(new URL("vendor/"+file,root));
    const bundled = await readFile(new URL("dist/library/"+file,root));
    assert.ok(source.equals(bundled),file);
  }
});
