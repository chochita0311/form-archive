import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { makeScale,convertCSS } from "../web/palette-tools.js";

const root = new URL("../", import.meta.url);
const read = file => readFile(new URL(file, root), "utf8");
const json = async file => JSON.parse(await read(file));
const families = await json("catalog/families.json");
const sources = await json("catalog/sources.json");
const records = (await Promise.all(families.map(f => json("catalog/" + f.id + ".json")))).flat();
const byId = new Map(records.map(item => [item.id, item]));
const files = await readdir(new URL("specimens/", root));

test("palette scales include the base, stay in gamut and distinguish lightness steps",()=>{
  for(const seed of ["#000000","#ffffff","#635bce"])for(const space of ["srgb","p3"]){
    const shades=makeScale(seed,11,space);
    assert.deepEqual(shades.map(s=>s.step),[50,100,200,300,400,500,600,700,800,900,950]);
    const base=shades.find(s=>s.base);
    assert.equal(base.color.to("srgb").toString({format:"hex",collapse:false}),seed);
    assert.ok(shades.every((s,i)=>s.color.inGamut(space,.0001) && (!i || s.color.coords[0]<shades[i-1].color.coords[0])));
  }
  assert.ok(makeScale("color(display-p3 1 0 0)",7,"p3").find(s=>s.base).color.inGamut("srgb")===false);
  assert.throws(()=>makeScale("#fff8",11,"srgb"));
  assert.throws(()=>makeScale("#fff",2,"srgb"));
});

test("CSS conversion preserves selectors, strings, URLs, scopes and translucent colors",()=>{
  const css='#abc { /* #123 */ --ink: #abcd; content: "#123"; mask: url(#fff); }\n@media (prefers-color-scheme: dark) { .swatch { background: linear-gradient(rgb(0 0 0), var(--end, #fff)); } }';
  const ok=convertCSS(css,"oklch");
  assert.equal(ok.colors.size,3);
  assert.match(ok.css,/--ink: oklch\([^;]+ \/ 0\.866667\)/);
  assert.equal(convertCSS(ok.css,"hex").css,css.replace("#abcd;","#aabbccdd;").replace("rgb(0 0 0)","#000000").replace("--end, #fff","--end, #ffffff"));
  assert.equal(convertCSS("a {color:var(--current);}", "hex").colors.size,0);
  assert.throws(()=>convertCSS(":root {","oklch"));
});

test("every component card with a preview has a current local poster",async()=>{
  const window={};
  runInNewContext(await read("dist/library/index.js"),{window});
  const files=new Set(await readdir(new URL("dist/library/component-previews/",root)));
  for(const item of window.FAIndex.list.filter(row=>row.kind==="component")){
    for(const ref of item.refs.filter(ref=>ref.preview)){
      const poster=ref.preview.poster;
      assert.ok(poster?.light,ref.p+"/"+ref.id+" needs npm run capture:components and a rebuild");
      for(const image of Object.values(poster))assert.ok(files.has(image),image);
    }
  }
});
const privateSourceDetail = /~\/|\/(?:Users|home)\/[^/]+\/|[a-z]:\\Users\\|[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i;

test("all source files offered by the built file pickers resolve to readable local content",async()=>{
  async function chunk(file){
    let value;
    runInNewContext(await read("dist/library/"+file+".js"),{FAData:(_,data)=>{value=data;}});
    return value;
  }
  const needed=new Map();
  const collect=(provider,files)=>{
    if(!needed.has(provider))needed.set(provider,new Set());
    for(const file of files.filter(Boolean))needed.get(provider).add(file);
  };
  for(const filename of await readdir(new URL("dist/library/data/",root))){
    const provider=filename.replace(/-\d+\.js$/,"");
    for(const row of await chunk("data/"+filename.slice(0,-3))){
      collect(provider,row.sourceFiles||[]);
      if(row.studyFile)collect("form-archive",[row.studyFile]);
      for(const impl of row.implementations||[]){
        collect(provider,[...(impl.files||[]),impl.docs]);
        for(const ex of impl.examples||[])collect(provider,[ex.displayFile,ex.previewFile,ex.file,...(ex.files||[])]);
      }
      for(const item of row.registryCatalog?.items||[]){assert.ok(item.sourceFiles?.length,item.id);collect("7ovr",item.sourceFiles);}
    }
  }
  for(const [provider,files] of needed){
    if(!files.size)continue;
    const index=await chunk("src/"+provider),shards=new Map();
    for(const file of files){
      const number=index[file];assert.ok(Number.isInteger(number),provider+"/"+file);
      if(!shards.has(number))shards.set(number,await chunk("src/"+provider+"-"+number));
      const body=shards.get(number)[file];
      assert.ok(typeof body==="string" && body.trim(),provider+"/"+file);
      if(provider==="form-archive")assert.equal(body,await read("dist/library/"+file),file+" must run the code offered by the reader");
    }
  }
});

test("NumberFlow and Vaul preview adaptations keep the publisher files available",async()=>{
  for(const [provider,cases] of [
    ["number-flow",new Set(["hero","suffix","motion-for-react","grouping","activity","countdown"])],
    ["vaul",new Set(["different-directions","controlled","default-open","without-scaled-background"])]
  ]){
    const originals=await json("vendor/"+provider+"/files.json");
    let rows;
    runInNewContext(await read("dist/library/data/"+provider+"-0.js"),{FAData:(_,data)=>{rows=data;}});
    const covered=new Set();
    for(const row of rows)for(const impl of row.implementations||[])for(const example of impl.examples||[]){
      if(impl.id!=="original" || !cases.has(example.id))continue;
      assert.ok(originals[example.file],example.file);
      assert.notEqual(example.file,example.previewFile);
      assert.ok(example.previewFile && example.module,example.id);
      covered.add(example.id);
    }
    assert.deepEqual(covered,cases);
  }
});

test("the offline entry references the current build of each script and stylesheet", async () => {
  const shell = await read("web/index.html"), entry = await read("dist/index.html");
  const assets = [...shell.matchAll(/(?:src|href)="([\w./-]+\.(?:css|js))"/g)].map(match => match[1]);
  assert.ok(assets.includes("library/examples.js"));
  for (const file of assets) {
    const digest = createHash("sha256").update(await readFile(new URL("dist/" + file, root))).digest("hex").slice(0,12);
    assert.ok(entry.includes('"' + file + '?v=' + digest + '"'), file);
  }
});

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
  assert.equal((await json("vendor/astryx/stories.json")).length,3305);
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
    const expected=new Set(records.map(r=>{
      const target=index.assetAliases[p+"-"+r.id];
      const ref=target?index.list.find(group=>group.id===target).refs.find(ref=>ref.p===p):r;
      return p+"/"+ref.id;
    }));
    assert.equal(meta.count,expected.size,p);
    assert.deepEqual([...allRefs.filter(s=>s.startsWith(p+"/"))].sort(),[...expected].sort(),p);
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
  const expected=["Astryx","Jakub Krehel","OKLCH Gamut Visualizer","OKLCH Color Palettes","loading.dev","shadcn/ui","Base UI","Radix UI","Sonner","Vaul","cmdk","NumberFlow","Emil Kowalski · pick-ui-library","Beautiful UI","RareUI → ShitUI","Magic UI","Aceternity UI","21st.dev","Motion","UI UX Pro Max","Griffin · AI for Designers","Griffin Wooldridge","Mobbin","Framer","Granola","Anything","디자인 가이드와 참고 저장소","UI 용어집","모션 용어집"];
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
      if(view==="palettes")assert.ok(["create","convert"].includes(id) || ["shadcn","oklch","radix"].includes(searchParams.get("source")),link);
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

test("Motion retains every public gallery ID and separates recordings from local repository examples",async()=>{
  const {records}=await json("catalog/providers/motion.json");
  const ids=records.map(row=>row.id).sort();
  assert.equal(createHash("sha256").update(ids.join("\n")).digest("hex"),"ea20fbc44b5aaea26b038e205eb9eb41870dc9c7538776649745134a24eeb055");
  const access={},platform={},files=await json("vendor/motion/files.json");
  for(const row of records){
    assert.equal(row.url,"https://motion.dev/examples/"+row.id);
    const gallery=row.motionGallery;
    assert.match(gallery.clip,/^https:\/\/images\.motion\.dev\/examples\/.+\.mp4$/);
    access[gallery.access]=(access[gallery.access]||0)+1;
    platform[gallery.platform]=(platform[gallery.platform]||0)+1;
    for(const impl of row.implementations||[])for(const example of impl.examples){
      assert.equal(gallery.access,"Free");
      assert.ok(files[example.file]);
      assert.equal(example.url.split("/blob/")[1].slice(41),example.file);
    }
  }
  assert.deepEqual(access,{"Free":184,"Motion+":350,"Account demo":17});
  assert.deepEqual(platform,{"JavaScript":131,"React":256,"Vue":164});
  assert.equal(Object.keys(files).length,7);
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
  const directory=shadcn.filter(r=>r.group==="Registry Directory");assert.equal(directory.length,631);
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
  assert.equal(other.length,11);assert.ok(other.every(e=>e.file && e.entry===e.file));
});

test("Aceternity registry blocks resolve to one described, searchable gallery item with an offline study", async () => {
  const {records} = await json("catalog/providers/aceternity-ui.json");
  const {aceternityBlocks} = await json("catalog/reading-sources.json");
  const window = {};
  runInNewContext(await read("dist/library/index.js"), {window});
  const {assetAliases, list} = window.FAIndex;
  const prefix = "aceternity-ui-";
  const index = new Map(list.map(group => [group.id, group]));
  const listings = records.filter(row => row.id.startsWith("registry-") && row.kind === "block");
  assert.equal(listings.length, 11);
  const standaloneStudies=["background-with-skewed-rectangles","background-with-skewed-lines","background-grid-with-dots"];
  assert.equal(Object.keys(aceternityBlocks).length, listings.length+standaloneStudies.length);
  for(const id of standaloneStudies){
    const ref=index.get(prefix+id).refs[0];
    assert.equal(ref.local,"Archive study");
    assert.equal(ref.formerGroup,undefined);
    assert.equal(assetAliases[prefix+"registry-"+id],undefined);
  }
  assert.equal(assetAliases[prefix+"registry-background-dots-masked"], prefix+"background-with-dots-masked");
  for (const source of listings) {
    const alias = prefix + source.id;
    const group = index.get(assetAliases[alias]);
    assert.ok(group && !index.has(alias), alias);
    assert.ok(group.terms.includes(alias), alias);
    const [ref] = group.refs;
    const study = aceternityBlocks[ref.id];
    const gallery = records.find(row => row.id === ref.id);
    assert.equal(study.registryId, source.registryEntries[0].id);
    assert.deepEqual([...ref.formerGroup], [source.group, "Registry · Installable items"]);
    assert.equal(ref.local, "Archive study");
    let item;
    runInNewContext(await read("dist/library/data/aceternity-ui-"+ref.b+".js"), {FAData(_, rows) { item=rows.find(row=>row.id===ref.id); }});
    assert.equal(item.title, gallery.title);
    assert.equal(item.url, gallery.url);
    assert.match(item.url, /^https:\/\/ui\.aceternity\.com\/blocks\//);
    assert.equal(item.archiveStudy, study.study);
    assert.equal(item.description, study.description);
    assert.notEqual(item.description, source.description);
    assert.equal(item.fields["Scope of use"], "paid");
    assert.deepEqual(JSON.parse(JSON.stringify(item.registryEntries)),source.registryEntries);
  }
});

test("browse topics, reference links and archived media ship with the offline build", async () => {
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
  const pro=list.filter(row=>row.refs.some(ref=>ref.p==="magic-ui" && reading.magicSections[ref.id]));
  assert.equal(pro.length,98);
  assert.equal(pro.filter(row=>row.refs[0].local==="Publisher demo").length,88);
  for(const row of pro){
    const ref=row.refs[0],study=reading.magicSections[ref.id].study;
    assert.equal(ref.publisherPoster,reading.magicSections[ref.id].poster);
    if(study){
      assert.equal(ref.local,"Archive study");
      assert.equal(ref.studyFile,"studies/"+study+".html");
      assert.equal(ref.runnable,true);
    }else assert.equal(ref.studyFile,undefined);
  }
  const motion=list.flatMap(row=>row.refs.filter(ref=>ref.p==="motion"));
  const studies=motion.filter(ref=>ref.studyFile);
  const variations=Object.values(await json("catalog/motion-patterns.json")).flat();
  assert.equal(new Set(variations).size,variations.length);
  const expectedPatterns=new Set([...variations,...Object.keys(reading.motionStudies)]);
  const expected=motion.filter(ref=>ref.count===undefined && expectedPatterns.has(ref.id.replace(/^(js|react|vue)-/,"")));
  assert.deepEqual(studies.map(ref=>ref.id).sort(),expected.map(ref=>ref.id).sort());
  assert.equal(motion.filter(ref=>ref.runnable && !ref.studyFile && !["Related example","Motion example"].includes(ref.local)).length,7);
  for(const asset of list.filter(asset=>asset.motion)){
    const ref=asset.refs[0];
    assert.ok(ref.runnable || asset.motion.access==="Free",ref.id);
  }
  for(const [pattern,file] of Object.entries(reading.motionStudies)){
    const refs=studies.filter(ref=>ref.id.replace(/^(js|react|vue)-/,"")===pattern);
    assert.ok(refs.length,pattern);
    assert.ok(refs.every(ref=>ref.runnable && ref.studyFile==="studies/"+file.replace(/^studio\//,"")+".html"),pattern);
    if(file.startsWith("studio/"))assert.equal(await read("dist/library/"+refs[0].studyFile),await read("dist/examples/"+file.slice(7)+".html"));
  }
  assert.equal(Object.keys(reading.magicSections).length,98);
  assert.equal(Object.keys(reading.guideNotes).length, 41);
  assert.equal(Object.keys(reading.landingPurposes).length, 34);
  const paths = media.flatMap(item => [item.poster, item.recording].filter(Boolean));
  assert.equal(paths.length, 347);
  const cards=Object.values(reading.magicSections).filter(entry=>entry.slug.startsWith("animated-feature-card-"));
  assert.equal(cards.length,10);
  assert.ok(cards.every(entry=>entry.description && entry.description!==entry.heading));
  assert.deepEqual(cards.filter(entry=>entry.recording).map(entry=>entry.slug).sort(),["animated-feature-card-2","animated-feature-card-3"]);
  for (const file of paths) {
    const source = await readFile(new URL("vendor/"+file,root));
    const bundled = await readFile(new URL("dist/library/"+file,root));
    assert.ok(source.equals(bundled),file);
  }
});
