import assert from "node:assert/strict";
import path from "node:path";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { chromium } from "playwright-core";

const directory=fileURLToPath(new URL("../dist/library/",import.meta.url));
const entry=new URL("../dist/index.html",import.meta.url).href;
const demos=new Map();
for(const name of await readdir(path.join(directory,"data"))) {
  const provider=name.replace(/-\d+\.js$/,"");
  runInNewContext(await readFile(path.join(directory,"data",name),"utf8"),{FAData(_,rows){
    for(const row of rows)for(const implementation of row.implementations||[])for(const ex of implementation.examples||[]) {
      if(!ex.module && provider!=="loading")continue;
      const symbol=provider==="loading"?row.component:ex.export||ex.exportName||"default";
      demos.set([provider,ex.module,symbol].join(":"),{provider,module:ex.module,symbol,item:row.id,example:ex.id});
    }
  }});
}
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try {
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:860},reducedMotion:"reduce",acceptDownloads:true});
  const outbound=new Set(),errors=[];
  context.on("request",req=>{if(/^https?:/.test(req.url()))outbound.add(req.url());});
  const page=await context.newPage();page.setDefaultTimeout(8000);
  page.on("pageerror",error=>errors.push(error.message));
  const open=hash=>page.goto(entry+hash);
  await page.emulateMedia({colorScheme:"dark"});
  await open("#/");
  await page.locator('html[data-theme="dark"]').waitFor({state:"attached"});
  await page.emulateMedia({colorScheme:"light"});
  await page.locator('html[data-theme="light"]').waitFor({state:"attached"});
  await page.locator(".home-work .asset-card").first().waitFor();
  assert.equal(await page.locator(".doors>a").count(),3);
  await page.locator(".door").nth(1).click();
  const loaderNames=await page.locator(".loader-grid .asset-card-info strong").allTextContents();
  assert.equal(new Set(loaderNames).size,36);
  await page.locator('[data-catalog-layout="names"]').click();assert.equal(await page.locator(".name-directory .asset-card-info").count(),36);
  await open("#/browse?from=shadcn");
  await page.locator("#catalog-group").selectOption("Blocks");assert.match(await page.locator(".collection-count").innerText(),/30 items/);
  await open("#/asset/loading-arc");
  const spinner=page.frameLocator("#official-preview iframe").locator("svg.ld-arc");
  await spinner.waitFor();
  await page.locator('[data-loader-prop="size"]').selectOption("96");
  await page.waitForFunction(()=>document.querySelector('[data-loader-prop="size"]').value==="96");
  await spinner.evaluate(el=>new Promise((resolve,reject)=>{let tries=0;const tick=()=>getComputedStyle(el).getPropertyValue("--ld-size").trim()==="96px"?resolve():++tries>70?reject(Error("loader size")):setTimeout(tick,20);tick();}));
  await page.locator("#loader-pause").click();
  await page.frameLocator("#official-preview iframe").locator("html[data-paused]").waitFor({state:"attached"});
  await open("#/asset/component-accordion?impl=shadcn%2Fradix");
  const acc=page.frameLocator("#official-preview iframe");
  const button=acc.locator('button[aria-expanded="false"]').first();await button.waitFor();
  const name=await button.innerText();await button.click();assert.equal(await acc.getByRole("button",{name,exact:true}).getAttribute("aria-expanded"),"true");
  const theme=page.locator("#theme-toggle");
  await theme.focus();await page.keyboard.press("Space");
  assert.equal(await theme.getAttribute("aria-pressed"),"true");
  await acc.locator('html[data-appearance="dark"]').waitFor({state:"attached"});
  assert.equal(await acc.getByRole("button",{name,exact:true}).getAttribute("aria-expanded"),"true");
  assert.match(page.url(),/component-accordion/);
  await page.reload();await page.locator('html[data-theme="dark"]').waitFor({state:"attached"});
  await page.emulateMedia({colorScheme:"dark"});await page.emulateMedia({colorScheme:"light"});
  assert.equal(await theme.getAttribute("aria-pressed"),"true");
  await open("#/links");
  assert.equal(await page.locator(".link-audit").count(),28);
  await page.locator("#link-status").selectOption("Catalog and original text");
  await page.locator(".link-audit strong").getByText("Emil Kowalski · pick-ui-library").waitFor();
  assert.equal(await page.locator(".link-audit").count(),1);
  await page.locator("#link-status").selectOption("");
  await page.locator("#search").fill("mobbin.com/explore");
  await page.locator(".link-audit strong").getByText("Mobbin",{exact:true}).waitFor();
  assert.equal(await page.locator(".link-audit").count(),1);
  assert.equal(await page.getByRole("link",{name:/Explore web app designs/}).getAttribute("href"),"https://mobbin.com/explore/web");
  assert.equal(await page.locator(".link-audit details").count(),0);
  await open("#/browse?from=shadcn&group=Registry+Directory&display=names");
  await page.locator(".collection-count").getByText(/613 items/).waitFor();
  await open("#/browse?from=uupm&group=갤러리+데이터+·+미구현&display=names");
  await page.locator(".collection-count").getByText(/68 items/).waitFor();
  await open("#/asset/uupm-demo-saas-analytics-dashboard");
  const roleColors=page.locator(".value-list [data-color]");await roleColors.first().waitFor();
  assert.equal(await roleColors.count(),4);assert.equal(await page.getByRole("link",{name:/Usage terms/}).getAttribute("href"),"https://www.uupm.cc/terms");
  await open("#/asset/sonner-toast?impl=sonner%2Fwebsite&example=types-action");
  let frame=page.frameLocator("#official-preview iframe");
  await frame.getByRole("button",{name:"Action",exact:true}).click();await frame.getByRole("button",{name:"Undo"}).waitFor();
  await open("#/asset/vaul-drawer?impl=vaul%2Fwebsite&example=side-drawer");
  frame=page.frameLocator("#official-preview iframe");
  await frame.getByRole("button").first().click();await frame.getByRole("dialog").waitFor();
  await open("#/asset/cmdk-command?impl=cmdk%2Fwebsite&example=framer");
  frame=page.frameLocator("#official-preview iframe");await frame.getByRole("combobox").fill("Radio");
  await frame.getByRole("option").first().waitFor();
  await open("#/asset/astryx-theme-matcha");
  frame=page.frameLocator("#official-preview iframe");await frame.getByRole("button",{name:"Button · 0",exact:true}).click();
  await frame.getByRole("button",{name:"Button · 1",exact:true}).waitFor();
  await frame.getByRole("button",{name:"Reset",exact:true}).click();await frame.getByRole("button",{name:"Button · 0",exact:true}).waitFor();
  await open("#/asset/radix-colors-blue?scale=p3-alpha&mode=dark");
  await page.locator("#scale-format").waitFor();assert.equal(await page.locator("#scale-format").inputValue(),"p3-alpha");
  const originalColors=await page.locator(".value-list code").allTextContents();
  await theme.click();assert.equal(await theme.getAttribute("aria-pressed"),"false");
  assert.deepEqual(await page.locator(".value-list code").allTextContents(),originalColors);
  assert.match(originalColors[0],/color\(display-p3/);
  const colorExport=page.waitForEvent("download");await page.locator("#download-scale").click();
  assert.match(await readFile(await (await colorExport).path(),"utf8"),/--blue-a1: color\(display-p3/);
  await open("#/asset/shadcn-color-blue");await page.locator("#scale-format").selectOption("oklch");
  await page.waitForFunction(()=>document.querySelector(".value-list code")?.textContent.startsWith("oklch("));
  assert.equal(await page.locator("[data-mode-choice]").count(),0);assert.equal(await page.locator(".value-list button span").first().innerText(),"50");
  const syntax=await page.locator(".value-list code").evaluateAll(nodes=>nodes.every(n=>CSS.supports("color",n.textContent)));assert.ok(syntax);
  await open("#/asset/shadcn-typeset-chat");await page.frameLocator("#official-preview iframe").getByText(/My Next.js dev server/).waitFor();
  await open("#/asset/component-button?impl=astryx%2Fastryx");
  await page.frameLocator("#official-preview iframe").getByRole("button",{name:"Primary",exact:true}).waitFor();
  await page.getByRole("button",{name:"Save Button"}).click();
  await open("#/saved");await page.reload();await page.locator(".asset-card-info").getByText("Button",{exact:true}).waitFor();
  await open("#/asset/oklch-indigo?mode=dark");
  const dark=await page.locator(".value-list code").allTextContents();assert.equal(dark.length,12);
  await page.getByRole("button",{name:"Light",exact:true}).click();const light=await page.locator(".value-list code").allTextContents();assert.notDeepEqual(light,dark);
  const dl=page.waitForEvent("download");await page.locator("#download-scale").click();const file=await dl;const css=await readFile(await file.path(),"utf8");assert.ok(css.includes(light[0])&&css.includes(dark[0]));
  await open("#/asset/uupm-icon-acorn");await page.locator(".glyph-weights img").first().waitFor();
  await page.waitForFunction(()=>[...document.querySelectorAll(".glyph-weights img")].length===6&&[...document.querySelectorAll(".glyph-weights img")].every(img=>img.naturalWidth>0));
  await open("#/browse/font?kind=font&q=ABeeZee");await page.locator(".font-sample span").waitFor();await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.locator(".font-sample span").evaluate(el=>document.fonts.check("18px "+getComputedStyle(el).fontFamily)));
  for(const width of [360,760,1280]){
    await page.setViewportSize({width,height:820});
    for(const hash of ["#/","#/browse/component","#/asset/oklch-indigo","#/asset/component-button?from=shadcn"]){
      await open(hash);await page.locator("main h1").waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+width+" "+hash);
    }
  }
  await open("#/asset/astryx-create-animator");
  await page.locator(".only-example").filter({hasText:"Playing cards in plain JavaScript"}).waitFor();
  assert.equal(await page.locator("#official-example").count(),0);
  for(const [kind,topics,total] of [["component",12,508],["guide",7,1570],["icon",25,1835]]){
    await open("#/browse/"+kind);
    const rows=page.locator(".topic-row");await rows.first().waitFor();
    assert.equal(await rows.count(),topics);
    assert.equal(await rows.locator(".topic-number").evaluateAll(nodes=>nodes.reduce((n,node)=>n+Number(node.textContent.replaceAll(",","")),0)),total);
  }
  await open("#/browse/guide?topic=framework");
  await page.locator('.topic-row[href*="sub=nextjs"]').click();
  assert.match(await page.locator(".collection-count").innerText(),/60 items/);
  await page.locator(".reading-row a").first().click();await page.locator(".guide-reading").waitFor();
  await page.locator(".asset-top .back").click();await page.locator(".reading-row").first().waitFor();
  assert.ok(page.url().includes("sub=nextjs"));
  await open("#/asset/shadcn-directory-7ovr");
  await page.locator("#registry-category").selectOption("template");
  assert.equal(await page.locator("#registry-entry option").count(),4);
  await page.locator("#registry-entry").selectOption("dashboard");await page.reload();
  await page.locator(".registry-reader h3").getByText("Dashboard",{exact:true}).waitFor();
  assert.ok(await page.locator(".registry-poster img").evaluate(async img=>{await img.decode();return img.naturalWidth>0;}));
  await open("#/asset/magic-ui-pro-section-animated-feature-card-2");
  const recording=page.locator(".has-film video");
  assert.equal(await recording.evaluate(video=>video.paused),true);
  await page.getByRole("button",{name:"Play hover interaction"}).click();
  await page.waitForFunction(()=>document.querySelector(".has-film video")?.currentTime>.15);
  await page.getByRole("button",{name:"Pause interaction"}).click();
  assert.ok(await recording.evaluate(video=>video.paused));
  await open("#/asset/uupm-landing-15");
  await page.locator(".wire-outline .wire-label").first().waitFor();
  assert.deepEqual(await page.locator(".wire-outline .wire-label").allTextContents(),["Hero with device mockup","Screenshots carousel","Features with icons","Reviews/ratings","Download CTAs"]);
  assert.equal(await page.locator("main iframe").count(),0);
  await open("#/asset/component-slider?impl=radix-primitives%2Foriginal&example=source-create-a-range-4");
  const thumbs=page.frameLocator("#official-preview iframe").getByRole("slider");
  await thumbs.nth(1).waitFor();
  assert.deepEqual(await thumbs.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-valuenow"))),["25","75"]);
  await thumbs.first().press("ArrowRight");
  assert.equal(await thumbs.first().getAttribute("aria-valuenow"),"26");
  assert.equal(await thumbs.nth(1).getAttribute("aria-valuenow"),"75");
  await page.locator("#source-code").getByText(/defaultValue=/).first().waitFor({state:"attached"});
  assert.ok(!(await page.locator("#source-code").textContent()).includes("__[25, 75]__"));
  const citationLinks=await page.locator("main .asset-citations a").evaluateAll(nodes=>nodes.map(node=>node.href));
  assert.equal(new Set(citationLinks).size,citationLinks.length);
  assert.ok(await page.locator("main").evaluate(node=>node.lastElementChild.matches(".asset-citations")));
  await open("#/asset/component-slider?impl=radix-themes%2Foriginal&example=hero-1");
  const track=page.frameLocator("#official-preview iframe").locator(".rt-SliderTrack");
  assert.ok((await track.boundingBox()).width>50,"a mounted thumb also needs a draggable track");
  await open("#/asset/magic-ui-code-comparison");
  await page.frameLocator("#official-preview iframe").locator("pre.shiki").first().waitFor();
  await open("#/asset/magic-ui-video-text");
  const movie=page.frameLocator("#official-preview iframe").locator("video");
  await movie.evaluate(video=>new Promise((resolve,reject)=>{
    if(video.readyState>=2){resolve();return;}
    video.addEventListener("loadeddata",resolve,{once:true});
    video.addEventListener("error",()=>reject(Error("local video asset")),{once:true});
  }));
  assert.match(await movie.evaluate(video=>video.currentSrc),/library\/media\/[^/]+\.webm$/);
  await open("#/asset/component-slider?impl=radix-primitives%2Foriginal&example=unavailable");
  await page.locator("main [role=status]").getByText(/That selection is unavailable/).waitFor();
  assert.ok(!page.url().includes("unavailable"));
  await open("#/browse/component?q=accordion");
  const gallery=page.locator(".component-card").filter({has:page.getByText("Accordion",{exact:true})}).first();
  await gallery.locator(".specimen-still").waitFor();
  await page.waitForFunction(()=>[...document.querySelectorAll(".component-stage img")].some(img=>img.complete && img.naturalWidth>0));
  assert.equal(await gallery.locator("iframe").count(),0);
  assert.equal(await page.locator("#gallery-motion").getAttribute("aria-pressed"),"false");
  await page.emulateMedia({reducedMotion:"no-preference"});
  await gallery.locator(".component-stage[data-playing] .specimen-next").waitFor({state:"attached"});
  await page.locator("#gallery-motion").click();
  assert.equal(await page.locator(".component-stage[data-playing]").count(),0);
  const galleryTarget=await gallery.locator(".component-stage").getAttribute("href");
  await gallery.locator(".asset-card-info a").click();assert.ok(page.url().endsWith(galleryTarget));
  await page.frameLocator("#official-preview iframe").locator('[aria-expanded]').first().waitFor();
  await open("#/browse/component?from=aceternity-ui");await page.locator(".component-reference").first().waitFor();
  assert.equal(await page.locator(".component-stage").count(),0);
  await open("#/asset/component-form");
  await page.frameLocator("#official-preview iframe").locator("form").first().waitFor();
  await open("#/asset/component-form?from=shadcn");
  await page.locator(".asset-citations .source-name").getByText("shadcn/ui",{exact:true}).waitFor();
  assert.equal(await page.locator("#official-preview iframe").count(),0);
  await page.emulateMedia({reducedMotion:"reduce"});
  for (const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    await open("#/asset/component-avatar-status-dot?impl=astryx%2Fastryx&example=example-avatar-status-dot-variants");
    const avatarExamples=page.locator("#official-example");
    const shortWidth=(await avatarExamples.boundingBox()).width;
    await avatarExamples.selectOption({index:0});await page.waitForFunction(()=>location.hash.includes("showcase-avatar-status-dot"));
    assert.equal((await avatarExamples.boundingBox()).width,shortWidth);
    assert.deepEqual(await page.locator(".usage-step h3").allTextContents(),["Install","Import"]);
    assert.equal(await page.locator(".reference-disclosures details").count(),3);
    await avatarExamples.click();await page.locator("#archive-picker-list").waitFor();
    await page.evaluate(()=>window.scrollBy(0,120));
    await page.locator("#archive-picker-list").waitFor({state:"detached"});
    await open("#/asset/component-button");
    const examples=page.locator("#official-example");
    await examples.click();
    await page.getByRole("listbox",{name:"Example",exact:true}).waitFor();
    const geometry=await examples.evaluate(el=>{
      const field=el.getBoundingClientRect(), first=document.getElementById("archive-picker-list").getBoundingClientRect();
      const range=document.createRange();range.selectNodeContents(el.querySelector("selectedcontent"));const text=range.getBoundingClientRect();
      return {centerX:text.left+text.width/2-field.left-field.width/2,centerY:text.top+text.height/2-field.top-field.height/2,bottom:field.bottom, firstTop:first.top, inset:getComputedStyle(el).backgroundPositionX, padding:getComputedStyle(el).paddingRight};
    });
    assert.ok(Math.abs(geometry.centerX)<=1 && Math.abs(geometry.centerY)<=2,"center the selected text inside the trigger");
    assert.ok(geometry.firstTop>=geometry.bottom,"picker should open below the trigger");
    assert.match(geometry.inset,/14px/);assert.equal(geometry.padding,"37px");
    await page.keyboard.press("Escape");
    await page.locator("#archive-picker-list").waitFor({state:"detached"});
    await examples.selectOption({index:1});
    await page.waitForFunction(()=>location.hash.includes("example=") && document.activeElement.id==="official-example");
    for (const reducedMotion of ["no-preference","reduce"]){
      await page.emulateMedia({reducedMotion});
      await open("#/browse/component?page=4");
      await page.locator(".page-shortcuts").waitFor();
      const shell=await page.locator("#catalog-provider").elementHandle();
      for (let pass=0;pass<2;pass++){
        await page.locator("#theme-toggle").click();
        assert.equal(await page.locator("#theme-toggle svg:visible").count(),1);
      }
      await page.getByRole("link",{name:"Next page",exact:true}).click();
      await page.locator(".collection-count").getByText(/97–120/).waitFor();
      assert.ok(await shell.evaluate(node=>node.isConnected),"retain collection controls across page changes");
      assert.equal(await page.locator(":focus").getAttribute("class"),"collection-count");
      if(reducedMotion==="reduce")assert.equal(await page.locator("#catalog-results").evaluate(el=>el.getAnimations().length),0);
      await page.goBack();
      await page.locator(".collection-count").getByText(/73–96/).waitFor();
    }
  }
  await page.close();
  const list=[...demos.values()],failures=[];
  async function mountGroup(rows){
    const tab=await context.newPage();
    await tab.goto(pathToFileURL(path.join(directory,"preview.html")).href+"#p=loading&x=Arc");
    await tab.locator("#demo svg").waitFor();
    for(const row of rows) {
      try{
        const problem=await tab.evaluate(async row=>{
          const runtime=await System.import("./js/runtime.js");
          const module=row.module?await System.import("./js/"+row.module+".js"):null;
          const el=document.createElement("div");el.id="demo";document.getElementById("demo").replaceWith(el);
          const app=runtime.mount(module,{provider:row.provider,name:row.symbol});
          await new Promise(resolve=>setTimeout(resolve,50));
          const problem=el.querySelector("[data-preview-error]")?.textContent||(!el.childNodes.length?"empty render":"");
          app.unmount();return problem;
        },row);
        if(problem)failures.push({...row,problem});
      }catch(error){failures.push({...row,problem:error.message.split("\n")[0]});}
    }
    await tab.close();
  }
  await Promise.all(Array.from({length:4},(_,i)=>mountGroup(list.filter((_,j)=>j%4===i))));
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);assert.deepEqual([...outbound],[]);
  console.log(list.length+" official preview exports mounted offline; live loader controls, accordion, Astryx buttons, palette CSS, font, SVG weights, saved items and responsive catalog passed.");
} finally {await browser.close();}
