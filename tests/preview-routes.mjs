import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { chromium } from "playwright-core";

const library = new URL("../dist/library/", import.meta.url);
const entry = new URL("../dist/index.html", import.meta.url).href;
const window = {};
runInNewContext(await readFile(new URL("index.js", library), "utf8"), {window});
const assets = new Map();
for (const asset of window.FAIndex.list) {
  for (const ref of asset.refs) assets.set(ref.p + "/" + ref.id, asset.id);
}

const routes = [];
const galleryRoutes = [];
const studyRoutes = [];
const communityTopics=[];
for (const file of await readdir(new URL("data/", library))) {
  const provider = file.replace(/-\d+\.js$/, "");
  function collect(_, rows) {
    for (const row of rows) {
      if(row.motionGallery)galleryRoutes.push({
        id:assets.get(provider+"/"+row.id),title:row.title,url:row.url,access:row.motionGallery.access,
        study:row.studyFile,article:row.offlineMotion?.file,
        original:row.implementations?.some(impl=>impl.examples.some(ex=>ex.module)),publicSource:row.publishedFile
      });
      if(row.studyFile)studyRoutes.push({id:assets.get(provider+"/"+row.id),file:row.studyFile});
      if(provider==="21st-dev" && row.directory)communityTopics.push(...row.directory.topics);
      for (const impl of row.implementations || []) {
        for (const example of impl.examples || []) {
          if (!example.module && provider !== "loading") continue;
          const asset = assets.get(provider + "/" + row.id);
          assert.ok(asset, provider + "/" + row.id);
          const query = new URLSearchParams({impl:provider + "/" + impl.id, example:example.id});
          const symbol = provider === "loading" ? row.component : example.export || example.exportName || "default";
          routes.push({hash:"#/asset/" + asset + "?" + query, example:example.id, provider, module:example.module || null, symbol});
        }
      }
    }
  }
  runInNewContext(await readFile(new URL("data/" + file, library), "utf8"), {FAData:collect});
}
assert.ok(routes.length, "No runnable catalog selections found");

async function checkPreview(tab, route) {
  await tab.goto(entry + route.hash, {waitUntil:"commit"});
  const marker = route.module ? "m=" + route.module : "x=" + route.symbol;
  const frame = tab.frameLocator('#official-preview[data-example=' + JSON.stringify(route.example) + '] iframe[src*=' + JSON.stringify(marker) + ']');
  await frame.locator("#demo > *, #demo[data-preview-error]").first().waitFor({state:"attached"});
  const actual = await frame.locator("body").evaluate(async body => {
    const query = new URLSearchParams(location.hash.slice(1));
    function hasLayout() {
      // Portals can paint outside #demo. A one-pixel rule is a real specimen.
      for (const el of body.querySelectorAll("*")) {
        if (el.id === "demo" || !el.checkVisibility({visibilityProperty:true})) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) return true;
      }
      return false;
    }
    function collapsedCanvasSurface(){
      const demo=body.querySelector("#demo"),canvases=[...demo.querySelectorAll("canvas")].filter(el=>el.checkVisibility({visibilityProperty:true}));
      if(!canvases.length || demo.innerText.trim() || demo.querySelector("img,svg,video,button,input"))return false;
      return canvases.every(canvas=>{
        const rect=canvas.getBoundingClientRect();
        return Math.min(rect.width,rect.height,canvas.width,canvas.height)<=1;
      });
    }
    // Some demos mount their content in an effect after the first render.
    if (!hasLayout() || collapsedCanvasSurface()) await new Promise(resolve => setTimeout(resolve, 250));
    return {
      provider:query.get("p"), module:query.get("m"), symbol:query.get("x"),
      errors:Array.from(body.querySelectorAll("[data-preview-error]"), el => el.textContent),
      visible:hasLayout() && !collapsedCanvasSurface()
    };
  });
  assert.deepEqual(actual, {provider:route.provider, module:route.module, symbol:route.symbol, errors:[], visible:true});
}

const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const context = await browser.newContext({offline:true, reducedMotion:"reduce", viewport:{width:1280, height:800}});
  let next = 0, checked = 0;
  const failures = [];
  async function checkBatches() {
    while (next < routes.length) {
      // Release batches instead of retaining thousands of iframe documents.
      const batch = routes.slice(next, next + 80);
      next += batch.length;
      const tab = await context.newPage();
      tab.setDefaultTimeout(12000);
      try {
        for (const route of batch) {
          try {
            await checkPreview(tab, route);
          } catch (error) {
            const detail = error.name === "AssertionError" ? JSON.stringify(error.actual) : error.message.split("\n")[0];
            const failure = route.hash + " — " + detail;
            console.error(failure);
            failures.push(failure);
          }
          if (++checked % 500 === 0) console.log(checked + " / " + routes.length + " detail previews");
        }
      } finally {
        await tab.close();
      }
    }
  }
  await Promise.all(Array.from({length:3}, checkBatches));
  assert.deepEqual(failures, []);
  console.log(routes.length + " catalog selections rendered in their offline detail iframes.");
  const gallery=await context.newPage();
  const articleErrors=[];
  gallery.on("pageerror",error=>articleErrors.push(gallery.url()+" — "+error.message));
  for(const item of galleryRoutes){
    await gallery.goto(entry+"#/asset/"+item.id,{waitUntil:"commit"});
    const original=gallery.locator('.motion-gallery nav a[href="'+item.url+'"]');
    await original.waitFor();
    const section=gallery.locator(".motion-gallery");
    assert.equal(await gallery.locator("main h1").innerText(),item.title);
    assert.equal(await section.locator("video").getAttribute("src"),null);
    assert.equal(await section.locator('a[href$="#source"]').count(),item.access==="Free"?1:0);
    if(item.publicSource)assert.ok(item.study||item.article||item.original,"Missing runnable example: "+item.id);
    if(item.study||item.article||item.original){
      await gallery.locator("#source-download:enabled").waitFor();
      assert.ok((await gallery.locator("#source-code").textContent()).trim().length>0,item.id);
    }
    if(item.article){
      const body=gallery.frameLocator('.motion-original iframe[src="library/'+item.article+'"]').locator("body");
      await body.evaluate(async node=>{
        const painted=()=>[...node.querySelectorAll("*")].some(el=>{
          const rect=el.getBoundingClientRect();
          return el.id!=="mount" && rect.width>0 && rect.height>0 && !el.matches("style,script");
        });
        for(let i=0;i<25&&!painted();i++)await new Promise(r=>setTimeout(r,20));
        if(!painted())throw Error("Empty public example");
      });
    }
  }
  assert.deepEqual(articleErrors,[]);
  await gallery.close();
  console.log(galleryRoutes.length+" Motion gallery routes opened offline with the correct publisher links.");
  const studies=await context.newPage();
  const studyErrors=[];
  studies.on("pageerror",error=>studyErrors.push(studies.url()+" — "+error.message));
  for(const {id,file} of studyRoutes){
    await studies.goto(entry+"#/asset/"+id,{waitUntil:"commit"});
    const frame=studies.frameLocator('.gallery-study iframe[src="library/'+file+'"]');
    await frame.locator("body").waitFor();
    assert.ok(await frame.locator("body").evaluate(body=>[...body.children].some(el=>el.getBoundingClientRect().height>0 && !el.matches("script,style")) && !body.innerText.includes("{{pattern}}")),id);
    await studies.locator("#source-download:enabled").waitFor();
    assert.equal(await studies.locator("#source-code").textContent(),await readFile(new URL(file,library),"utf8"),id);
  }
  assert.deepEqual(studyErrors,[]);
  await studies.close();
  console.log(studyRoutes.length+" independent study routes opened their own runnable HTML and matching source.");
  const subjects=await context.newPage();
  for(const [,slug,asset,provider] of communityTopics){
    await subjects.goto(entry+"#/asset/"+asset+"?from="+provider,{waitUntil:"commit"});
    await subjects.locator('.asset-title [data-save="'+asset+'"]').waitFor();
    await subjects.frameLocator('#official-preview iframe[src*="p='+provider+'&"]').locator('#demo > *').first().waitFor({state:"attached"});
    assert.equal(await subjects.frameLocator("#official-preview iframe").locator("[data-preview-error]").count(),0,slug);
  }
  console.log(communityTopics.length+" community subjects opened a local example from the associated library.");
} finally {
  await browser.close();
}
