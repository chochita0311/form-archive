import assert from "node:assert/strict";
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const dist = new URL("../dist/", import.meta.url);
const entry = new URL("index.html", dist).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
const scratch = await mkdtemp(join(tmpdir(), "form-archive-check-"));
const errors = [], outbound = [], exercised = new Set();
try {
  const context = await browser.newContext({viewport:{width:1360,height:900},acceptDownloads:true});
  await context.setOffline(true);
  context.on("request", req => { if (/^https?:/.test(req.url())) outbound.push(req.url()); });
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  const atlas = await context.newPage(), demo = await context.newPage();
  await atlas.bringToFront();
  atlas.setDefaultTimeout(6000); demo.setDefaultTimeout(6000);
  async function run(id, check) {
    await demo.goto(new URL("examples/" + id + ".html", dist).href);
    try { await check(demo); } catch (error) { throw new Error(id + ": " + error.message, {cause:error}); }
    exercised.add(id);
  }
  async function input(locator, value) {
    await locator.evaluate((node, v) => { node.value = v; node.dispatchEvent(new Event("input",{bubbles:true})); }, String(value));
  }
  const click = (page, name) => page.getByRole("button",{name,exact:true}).click();
  const shown = (page, text) => page.getByText(text,{exact:true}).first().waitFor({state:"visible"});
  await atlas.goto(entry+"#/studio");
  const inventory = await atlas.evaluate(() => window.formArchiveCatalog.specimens.map(item => item.id));
  await atlas.locator(".palette-grid").first().waitFor();
  await atlas.waitForLoadState("networkidle");
  assert.equal(await atlas.evaluate(() => scrollY),0);
  assert.equal(await atlas.getByRole("heading",{name:"Design element library"}).count(),1);
  assert.equal(await atlas.locator(".palettes .palette").count(),3);
  await atlas.getByRole("button",{name:"Copy #FC603F"}).click();
  await atlas.locator("#notice").getByText(/#FC603F/).waitFor();
  await atlas.getByRole("button",{name:"List",exact:true}).click();
  assert.equal(await atlas.locator(".index-title").count(),inventory.length);
  assert.equal(await atlas.locator("main iframe").count(),0);
  await atlas.locator('[data-family="color"]').click();
  const colorCount = await atlas.evaluate(() => window.formArchiveCatalog.specimens.filter(item => item.family === "color").length);
  await atlas.waitForFunction(n => document.querySelectorAll(".index-title").length === n,colorCount);
  await atlas.getByRole("button",{name:"Preview",exact:true}).click();
  assert.equal(await atlas.locator(".card").count(),colorCount);
  const fanCard = atlas.frameLocator('iframe[src="examples/swatch-fan.html"]');
  const fanButton = fanCard.getByRole("button",{name:"Dusk",exact:true});
  await fanButton.waitFor();
  assert.ok(await fanButton.evaluate(b => b.getBoundingClientRect().bottom <= innerHeight), "all palette selectors fit compact preview");
  await atlas.locator("#search").fill("색역");
  assert.equal(await atlas.locator(".card-title h3").innerText(),"Gamut probe");
  await atlas.locator("#search").fill("__missing__"); await shown(atlas,"No matching elements.");
  await atlas.locator("#clear").click(); await atlas.locator("[data-nav=studio]").click();
  await atlas.locator("#search").fill("변경 저장");
  assert.equal(await atlas.locator(".card-title h3").innerText(),"Press button");
  await atlas.locator("#search").fill("Mineral");
  await atlas.locator(".palette a").click();
  let paletteFrame = atlas.frameLocator("#live-frame");
  await paletteFrame.locator('[data-mode=mineral][aria-pressed=true]').waitFor();
  await atlas.waitForFunction(() => document.querySelector("#current-css")?.textContent.includes("#193C45"));
  await paletteFrame.getByRole("button",{name:"Pigment"}).click();
  await paletteFrame.locator('[data-mode=pigment][aria-pressed=true]').waitFor();
  await atlas.waitForFunction(() => document.querySelector("#current-css")?.textContent.includes("#FC603F"));
  await atlas.locator("[data-nav=palettes]").click();
  await atlas.locator("#palette-count").getByText("293 palettes").waitFor();
  assert.deepEqual(await atlas.locator(".palette-scope h2").allTextContents(),["OKLCH","Radix Colors","shadcn/ui","Form Archive","UI UX Pro Max"]);
  assert.match(await atlas.locator(".palette-scope").filter({has:atlas.getByRole("heading",{name:"shadcn/ui",exact:true})}).innerText(),/50–950/);
  await atlas.locator("#palette-source").selectOption("oklch");
  await atlas.locator("#search").fill("blue");
  const selectedScale=await atlas.locator(".palette a").first().getAttribute("href");
  await atlas.locator(".palette a").first().click();
  await atlas.locator('[data-nav="palettes"][aria-current="page"]').waitFor();
  await atlas.locator("#crumb").getByRole("link",{name:"Color palettes"}).click();
  await atlas.locator("#palette-source").waitFor();
  assert.equal(await atlas.locator("#palette-source").inputValue(),"oklch");
  assert.equal(await atlas.locator("#search").inputValue(),"blue");
  assert.equal(await atlas.locator(":focus").getAttribute("href"),selectedScale);
  await atlas.locator("#search").fill("");
  await atlas.locator("#palette-source").selectOption("");
  await atlas.getByRole("button",{name:"View all 26 shadcn/ui palettes"}).click();
  assert.equal(await atlas.locator("#palette-source").inputValue(),"shadcn");
  assert.equal(await atlas.locator(".palette").count(),26);
  await atlas.locator("#palette-source").selectOption("");
  const more = atlas.getByRole("button",{name:"More palettes"});
  while (await more.isVisible()) await more.click();
  assert.equal(await atlas.locator(".palette").count(),293);
  await atlas.locator("#palette-source").selectOption("uupm");
  await shown(atlas,"194 palettes");
  await atlas.locator("#search").fill("자산 관리"); await atlas.locator(".palette a").click();
  paletteFrame = atlas.frameLocator("#live-frame");
  await paletteFrame.locator('select[data-preset] option:checked[value="uupm-91"]').waitFor({state:"attached"});
  await paletteFrame.locator('[data-part="role"]').selectOption("border");
  await paletteFrame.getByText("--border · rgba(255,255,255,0.08)",{exact:true}).waitFor();
  await atlas.waitForFunction(() => document.querySelector("#current-css")?.textContent.includes("--border: rgba(255,255,255,0.08)"));
  const detachedPalette = atlas.locator("#open-example");
  await atlas.waitForFunction(() => document.querySelector("#open-example").hash.includes("role=border"));
  await demo.goto(await detachedPalette.evaluate(a=>a.href));
  await shown(demo,"--border · rgba(255,255,255,0.08)");
  assert.equal(await demo.locator("[data-preset]").inputValue(),"uupm-91");
  await atlas.locator(".back").click();
  await shown(atlas,"1 palette");
  assert.equal(await atlas.locator("#search").inputValue(),"자산 관리");
  await atlas.locator("[data-nav=studio]").click();
  await atlas.locator("#search").fill("shared element");
  await atlas.locator(".card [data-save]").click();
  await atlas.locator("[data-nav=saved]").click(); await atlas.reload();
  assert.equal(await atlas.locator(".card-title h3").innerText(),"Shared element");
  await atlas.locator(".card [data-save]").click(); await shown(atlas,"Save an element with its bookmark to find it here.");
  await atlas.locator("[data-nav=sources]").click(); await atlas.locator("#source-kinds").selectOption("Video glossary");
  assert.equal(await atlas.locator(".source-row").count(), 2);
  await atlas.getByRole("link",{name:"24 Essential Animation Terms",exact:true}).click();
  await atlas.locator(".term-list a").first().waitFor();
  assert.equal(await atlas.locator(".term-list a").count(),24);
  assert.equal(await atlas.locator(".source-body code").count(),0);
  await atlas.locator(".term-list").getByText("Custom Cursor",{exact:true}).click();
  await atlas.locator("h1").getByText("Pointer field").waitFor();
  await atlas.frameLocator("#live-frame").locator("select[data-preset] option:checked[value=cursor]").waitFor({state:"attached"});
  await atlas.goto(entry + "#/s/swatch-fan");
  let frame = atlas.frameLocator("#live-frame");
  await click(frame, "Mineral");
  await atlas.waitForFunction(() => document.querySelector("#current-css").textContent.includes("#193C45"));
  await atlas.locator('[data-part-key="deck"]').click(); await shown(atlas, "Highlighting 1 match");
  await click(atlas,"Code and export");
  await atlas.getByRole("button",{name:"Copy full HTML"}).click();
  // A restricted browser may expose only the fallback. The offline download path must work independently.
  await atlas.goto(entry + "#/s/dialog-drawer");
  frame = atlas.frameLocator("#live-frame");
  await frame.getByRole("button",{name:"Open settings"}).waitFor();
  await atlas.locator('[data-part-key="panel"]').click(); await shown(atlas,"This part is hidden in the current state.");
  await click(frame,"Open settings"); await shown(atlas,"Highlighting 1 match");
  await frame.getByRole("button",{name:"Close",exact:true}).press("Escape");
  await shown(atlas,"This part is hidden in the current state.");

  await atlas.goto(entry+"#/s/accordion-stack");
  const editor=atlas.locator(".preview-editor"), markup=editor.getByRole("textbox",{name:"Specimen markup"});
  await editor.locator("summary").click();
  await frame.getByText("Print specifications",{exact:true}).waitFor();
  const sourceMarkup=await markup.inputValue();
  const editedMarkup=sourceMarkup.replace("Print specifications","Revised print run");
  await markup.fill(editedMarkup);
  await markup.press("Control+Enter");
  await frame.getByText("Revised print run",{exact:true}).waitFor();
  const editedDownload=atlas.waitForEvent("download");
  await editor.getByRole("button",{name:"Download edited HTML"}).click();
  const result=await editedDownload, exportPath=join(scratch,result.suggestedFilename());
  await result.saveAs(exportPath);
  const originalHTML=await readFile(new URL("examples/accordion-stack.html",dist),"utf8");
  assert.equal(await readFile(exportPath,"utf8"),originalHTML.replace(sourceMarkup,()=>editedMarkup));
  await demo.goto(pathToFileURL(exportPath).href);
  await demo.locator("summary").getByText("Shipping",{exact:true}).click();
  assert.equal(await demo.locator("details[open] summary").innerText(),"Shipping");
  await atlas.goto(entry+"#/s/dialog-drawer");
  await frame.getByRole("button",{name:"Open settings"}).waitFor();
  await atlas.goBack();
  await editor.locator("summary").click();
  assert.equal(await markup.inputValue(),editedMarkup);
  await frame.getByText("Revised print run",{exact:true}).waitFor();
  await editor.getByRole("button",{name:"Reset",exact:true}).click();
  await frame.getByText("Print specifications",{exact:true}).waitFor();
  assert.equal(await markup.inputValue(),sourceMarkup);
  await atlas.goto(entry + "#/s/undo-toast");
  await click(atlas,"Code and export");
  await atlas.waitForFunction(() => document.querySelector("#source-code")?.textContent.includes("from \"sonner\""));
  const downloadEvent = atlas.waitForEvent("download");
  await atlas.getByRole("link",{name:"Download HTML"}).click();
  const downloaded = await downloadEvent, dest = join(scratch, downloaded.suggestedFilename());
  await downloaded.saveAs(dest);
  const embedCode = await atlas.locator("#embed-code").textContent();
  assert.equal(await readFile(dest,"utf8"),await readFile(new URL("examples/undo-toast.html",dist),"utf8"));
  await demo.bringToFront();
  await demo.goto(pathToFileURL(dest).href);
  await click(demo,"Archive note"); await click(demo,"Undo"); await shown(demo,"In the worklist");
  await click(demo,"Archive note"); await demo.mouse.move(0,0);
  await demo.getByRole("button",{name:"Undo"}).waitFor({state:"detached",timeout:10000});
  await click(demo,"Restore from archive"); await shown(demo,"In the worklist"); exercised.add("undo-toast");

  const host = join(scratch, "host.html");
  await writeFile(host, '<!doctype html><html lang="ko"><title>Independent frames</title>' + embedCode + embedCode + '</html>');
  await demo.goto(pathToFileURL(host).href);
  const firstFrame = demo.frameLocator("iframe").nth(0), secondFrame = demo.frameLocator("iframe").nth(1);
  await click(firstFrame,"Archive note"); await shown(firstFrame,"In the archive"); await shown(secondFrame,"In the worklist");

  // Consume the exported component in another React root without the atlas or its demo wrapper.
  const hostBundle = await build({
    stdin:{
      contents:`import {createRoot} from "react-dom/client";
        import {Toaster} from "sonner";
        import {ArchiveNote} from "./specimens/undo-toast.jsx";
        createRoot(document.getElementById("root")).render(<><ArchiveNote title="Paper"/><ArchiveNote title="Ink"/><Toaster expand/></>);`,
      resolveDir:fileURLToPath(new URL("../",import.meta.url)), loader:"jsx"
    },
    jsx:"automatic", bundle:true, write:false, minify:true, define:{"process.env.NODE_ENV":'"production"'}
  });
  await writeFile(join(scratch,"host.js"),hostBundle.outputFiles[0].contents);
  await writeFile(host,'<!doctype html><html lang="ko"><title>Independent React host</title><div id="root"></div><script src="host.js"></script></html>');
  await demo.goto(pathToFileURL(host).href);
  const paper = demo.locator("article").filter({hasText:"Paper"}), ink = demo.locator("article").filter({hasText:"Ink"});
  await click(paper,"Archive note"); await click(ink,"Archive note");
  await click(demo.locator("[data-sonner-toast]").filter({hasText:"Ink Archived"}),"Undo");
  await shown(paper,"In the archive"); await shown(ink,"In the worklist");
  await click(demo.locator("[data-sonner-toast]").filter({hasText:"Paper Archived"}),"Undo");
  await shown(paper,"In the worklist");

  await run("press-button",async p => {
    await p.getByRole("combobox").selectOption("outline");
    assert.equal(await p.getByRole("button").getAttribute("data-variant"),"outline");
    await p.getByRole("button").press("Space"); await shown(p,"Saving…"); await shown(p,"✓ Changes saved");
    assert.equal(await p.getByRole("button").evaluate(b => b === document.activeElement),true);
  });
  await run("dialog-drawer",async p => {
    await p.getByRole("combobox").selectOption("drawer"); await click(p,"Open settings"); await p.locator(".drawer").waitFor();
    const close=p.getByRole("button",{name:"Close",exact:true});
    await close.press("Tab"); assert.ok(await close.evaluate(b => b === document.activeElement));
    await close.press("Escape"); await p.getByRole("dialog").waitFor({state:"hidden"});
    await p.waitForFunction(() => document.activeElement?.matches("[data-part=trigger]"));
  });
  await run("command-menu",async p => {
    await click(p,"Open command menu"); const box=p.getByRole("combobox");
    await box.fill("__missing_command__"); await shown(p,"No matching commands."); await box.fill("");
    await box.press("ArrowDown"); await box.press("Enter");
    await shown(p,"Save palette Selected"); await click(p,"Open command menu"); await p.getByRole("combobox").press("Escape");
    await p.getByRole("combobox").waitFor({state:"hidden"});
  });
  await run("tab-strip",async p => {
    const first=p.getByRole("tab",{name:"Ink"}); await first.press("ArrowRight"); await shown(p,"Ivory stock · 120 g/m²");
    await p.getByRole("tab",{name:"Paper"}).press("End"); await shown(p,"Saddle stitch · 32 pages");
  });
  await run("accordion-stack",async p => {
    await p.getByText("Shipping",{exact:true}).click();
    assert.equal(await p.locator("details[open]").count(),1); await shown(p,"Ships from the day after publication");
  });
  await run("sort-popover",async p => {
    await click(p,"Sort · Name"); await p.getByLabel("Newest").check(); await shown(p,"Moss · Amber · Indigo");
    await click(p,"Sort · Newest"); await p.keyboard.press("Escape"); assert.ok(!await p.locator("[popover]").isVisible());
  });
  await run("focus-tooltip",async p => {
    await p.getByRole("button").focus(); await p.getByRole("tooltip").waitFor(); await p.keyboard.press("Escape"); assert.ok(!await p.getByRole("tooltip").isVisible());
  });
  await run("loading-states",async p => {
    await p.getByRole("combobox").selectOption("fail"); await click(p,"Load"); await shown(p,"Waiting for a response");
    await shown(p,"Connection failed"); await click(p,"Retry"); await shown(p,"1 result");
    await p.getByRole("combobox").selectOption("empty"); await click(p,"Load"); await shown(p,"No data");
  });
  await run("swatch-fan",async p => { await click(p,"Dusk"); assert.match(await p.locator("[data-export]").textContent(),/#292742/); });
  await run("role-palette",async p => {
    const sets = p.locator("select[data-preset]");
    assert.equal(await sets.locator("option").count(),194);
    const mismatches = await p.evaluate(() => {
      const data = JSON.parse(document.querySelector("#role-palettes").textContent);
      const select = document.querySelector("[data-preset]"), proof = document.querySelector(".proof"), errors = [];
      for (const palette of data.sets) {
        select.value = palette.id; select.dispatchEvent(new Event("change"));
        const tokens = document.querySelector("[data-export]").textContent;
        for (const [i,role] of data.roles.entries()) {
          if (proof.style.getPropertyValue("--" + role) !== palette.values[i] || !tokens.includes("--" + role + ": " + palette.values[i] + ";")) errors.push(palette.id + "/" + role);
        }
      }
      return errors;
    });
    assert.deepEqual(mismatches,[]);
    await sets.selectOption("uupm-67"); await p.locator("[data-part=role]").selectOption("accent");
    await shown(p,"--accent · #EC4899");
    const tokens = await p.locator("[data-export]").textContent();
    assert.equal(tokens.match(/  --/g).length,16);
    assert.match(await p.locator("#role-palettes").textContent(),/Copyright \(c\) 2024 Next Level Builder/i);
  });
  await run("oklch-gamut",async p => {
    const ranges=p.getByRole("slider"), plane=p.locator("canvas");
    const initial=await p.locator("output").textContent();assert.equal(await p.locator("[data-copy-color=hex]").innerText(),"#3a93e6");
    await input(ranges.nth(2),180);assert.equal(await p.locator("output").textContent(),initial);
    await plane.focus();await p.keyboard.press("Enter");assert.match(await p.locator("output").innerText(),/180\)/);
    await p.keyboard.press("ArrowUp");assert.match(await p.locator("output").innerText(),/66%/);
    await plane.click({position:{x:8,y:12}});assert.notEqual(await p.locator("output").textContent(),initial);
    await input(ranges.nth(2),250);await input(ranges.nth(0),65);await input(ranges.nth(1),0); await shown(p,"oklch(65% 0 250) sRGB in gamut · Display P3 in gamut");
    await input(ranges.nth(2),29); await input(ranges.nth(1),.27); assert.match(await p.locator("output").textContent(),/sRGB out of gamut.*Display P3 in gamut/);
    await input(ranges.nth(1),.4); assert.match(await p.locator("output").textContent(),/sRGB out of gamut.*Display P3 out of gamut/);
  });
  await run("contrast-pair",async p => {
    const colors=p.locator("input"); await input(colors.nth(0),"#000000"); await input(colors.nth(1),"#ffffff");
    await shown(p,"21.00:1 · Normal text pass  · Large text pass");
    await input(colors.nth(0),"#777777"); await shown(p,"4.48:1 · Normal text fail  · Large text pass");
  });
  await run("frosted-glass",async p => { await input(p.getByRole("slider"),12); await shown(p,"12px"); });
  await run("type-scale",async p => { await p.getByRole("combobox").selectOption("1.500"); assert.match(await p.locator("[data-export]").textContent(),/4\.219rem/); });
  await run("kinetic-type",async p => {
    for (const mode of ["Typewriter","Text Scramble","Split Text"]) {
      await p.getByRole("combobox").selectOption(mode); await click(p,"Play");
      await p.waitForFunction(()=>document.querySelector(".word").textContent === "Summer Ink");
    }
  });
  await run("bento-grid",async p => {
    await click(p,"Narrower"); await p.waitForFunction(()=>document.querySelector(".viewport").clientWidth <= 160);
    assert.equal(await p.locator(".grid").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),2);
    await p.getByRole("combobox").selectOption("equal"); assert.ok(!await p.locator(".bento").count());
  });
  await run("page-shell",async p => {
    for (const layout of ["hero","split","sidebar","sticky"]) { await p.getByRole("combobox").selectOption(layout); await p.locator(".mini."+layout).waitFor(); }
    assert.equal(await p.locator(".mini header").evaluate(el=>getComputedStyle(el).position),"sticky");
  });
  await run("snap-rail",async p => { await click(p,"Next"); await shown(p,"2 / 3"); await click(p,"Next"); await shown(p,"3 / 3"); assert.ok(await p.getByRole("button",{name:"Next"}).isDisabled()); });
  await run("spacing-rhythm",async p => { await input(p.getByRole("slider"),8); assert.match(await p.locator("[data-export]").textContent(),/--space-4: 32px/); });
  await run("orbit-loader",async p => { await click(p,"Pause"); await p.getByRole("combobox").selectOption("wave"); assert.equal(await p.locator("i").first().evaluate(el=>getComputedStyle(el).animationPlayState),"paused"); });
  await run("easing-curves",async p => { await p.getByLabel("Duration").selectOption("180"); await p.getByLabel("Easing").selectOption("0,0,1,1"); assert.match(await p.locator("[data-export]").textContent(),/--duration: 180ms/); await click(p,"Play"); assert.match(await p.locator("[data-export]").textContent(),/cubic-bezier\(0,0,1,1\)/); });
  await run("motion-basics",async p => {
    for (const mode of ["Fade","Slide","Scale"]) { await p.getByRole("combobox").selectOption(mode); await click(p,"Play"); }
    await input(p.locator("#delay"),250); await shown(p,"400ms · delay 250ms");
  });
  await run("spring-bounce",async p => { for (const mode of ["Spring","Bounce"]) { await p.getByRole("combobox").selectOption(mode); await click(p,"Play"); assert.ok(await p.locator(".ball").evaluate(el=>el.getAnimations().length)); } });
  await run("stagger-reveal",async p => { await click(p,"Replay reveal"); await p.locator(".set.show").waitFor(); });
  await run("count-up",async p => { await p.getByRole("combobox").selectOption("9650"); await shown(p,"9,650"); });
  await run("path-study",async p => { await p.getByRole("combobox").selectOption("Motion Path"); await click(p,"Play"); await p.waitForFunction(()=>Number(document.querySelector("circle").getAttribute("cx")) < 120); await p.waitForFunction(()=>Number(document.querySelector("circle").getAttribute("cx")) > 225); });
  await run("morph-icon",async p => { await click(p,"Open contents"); await shown(p,"Foreword · Field notes · Index"); await click(p,"Close contents"); assert.ok(!await p.locator("#contents").isVisible()); });
  await run("marquee-loop",async p => { await click(p,"Pause"); assert.equal(await p.locator(".tape").evaluate(el=>getComputedStyle(el).animationPlayState),"paused"); });
  await run("pinned-scene",async p => { await input(p.getByRole("slider"),80); await shown(p,"Afterglow"); await p.getByRole("combobox").selectOption("across"); assert.match(await p.locator(".layer").evaluate(el=>el.style.transform),/px/); });
  await run("shared-view",async p => { await click(p,"Open details"); await shown(p,"Hardcover · 128 pages"); await click(p,"Back to list"); await shown(p,"List"); });
  await run("pointer-field",async p => { for (const mode of ["cursor","tilt","magnet"]) { await p.getByRole("combobox").selectOption(mode); await click(p,"Move position"); } await click(p,"Select specimen"); await shown(p,"Selected"); });
  await run("confetti",async p => { await click(p,"Complete"); await shown(p,"✓"); await p.waitForFunction(()=>!document.querySelector(".particle")); });
  assert.deepEqual([...exercised].sort(),inventory.sort());

  await demo.emulateMedia({reducedMotion:"reduce"});
  await demo.goto(new URL("examples/count-up.html",dist).href); await demo.getByRole("combobox").selectOption("42"); await shown(demo,"42");
  await demo.goto(new URL("examples/confetti.html",dist).href); await click(demo,"Complete"); assert.equal(await demo.locator(".particle").count(),0);
  await demo.goto(new URL("examples/shared-view.html",dist).href); await click(demo,"Open details"); await shown(demo,"Hardcover · 128 pages");
  await atlas.bringToFront();
  const videos = await atlas.evaluate(() => window.formArchiveCatalog.sources.filter(s => s.terms));
  let presetCount = 0;
  for (const video of videos) {
    await atlas.goto(entry + "#/source/" + video.id);
    await atlas.locator(".term-list a").first().waitFor();
    const links = await atlas.locator(".term-list a").evaluateAll(nodes => Object.fromEntries(nodes.map(a => [a.textContent, a.href])));
    for (const [term, target, mode] of video.terms) {
      const url = new URL(links[term]);
      assert.equal(url.hash.split("?")[0], "#/s/" + target);
      if (!mode) continue;
      const previousFrame = await atlas.locator("#live-frame").elementHandles();
      await atlas.goto(url.href);
      if (previousFrame.length) await previousFrame[0].waitForElementState("hidden");
      await atlas.frameLocator("#live-frame").locator("select[data-preset]").waitFor({state:"attached"});
      const embed = await (await atlas.locator("#live-frame").elementHandle()).contentFrame();
      await embed.waitForFunction(value => document.querySelector("select[data-preset]")?.value === value, mode, {polling:40,timeout:5000});
      if (term === "Drawer") await embed.locator(".panel.drawer").waitFor();
      presetCount++;
    }
  }
  for (const width of [320,390,768,1360]) {
    await atlas.setViewportSize({width,height:820});
    for (const hash of ["#/", "#/?view=list", "#/palettes", "#/s/role-palette?mode=uupm-162", "#/s/oklch-gamut", "#/source/video-motion"]) {
      await atlas.goto(entry+hash); await atlas.locator("h1").waitFor();
      assert.ok(await atlas.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), "page overflow at " + width + " " + hash);
    }
  }
  await atlas.setViewportSize({width:390,height:844});
  await atlas.goto(entry+"#/s/role-palette?mode=uupm-194&role=muted-foreground");
  const longRole = atlas.frameLocator("#live-frame");
  await longRole.locator(".proof").getByText("Earth Observation / Satellite Imagery Viewer",{exact:true}).waitFor();
  assert.equal(await longRole.locator("[data-part=role]").inputValue(),"muted-foreground");
  assert.ok(await longRole.locator(".proof").evaluate(el => el.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth), "long role fits mobile frame");
  await atlas.goto(entry+"#/s/swatch-fan?mode=dusk");
  const dusk = atlas.frameLocator("#live-frame").getByRole("button",{name:"Dusk"});
  await dusk.waitFor(); await dusk.focus();
  assert.ok(await dusk.evaluate(el => el.getBoundingClientRect().bottom+3 <= innerHeight),"selector focus ring fits mobile detail");
  await atlas.goto(entry);
  const menu = atlas.locator("#browse-menu"), opener = atlas.locator("#menu-open");
  await opener.click(); assert.equal(await menu.evaluate(d=>d.open),true); await atlas.keyboard.press("Escape");
  await menu.waitFor({state:"hidden"}); assert.ok(await opener.evaluate(el=>el === document.activeElement));
  await opener.click(); await menu.locator("[data-nav=component]").click(); await menu.waitFor({state:"hidden"});
  await atlas.getByRole("heading",{name:"Components",exact:true}).waitFor();
  await atlas.goBack(); await atlas.getByRole("heading",{name:"Form Archive",exact:true}).waitFor();
  await atlas.keyboard.press("/"); assert.ok(await atlas.locator("#search").evaluate(e=>e===document.activeElement));
  await atlas.goto(entry+"#/s/press-button"); await atlas.locator("#search").fill("역할별"); await atlas.locator("#search").press("Enter");
  await atlas.locator(".card-title h3").getByText("Semantic palette").waitFor();
  let frameLayouts = 0;
  const families = await atlas.evaluate(() => window.formArchiveCatalog.families.map(f=>f.id));
  for (const width of [320,390,768,900,1360]) {
    await atlas.setViewportSize({width,height:900});
    for (const family of families) {
      await atlas.goto(entry+"#/?family="+family);
      await atlas.waitForFunction(id => document.querySelector("#directory [aria-current]")?.dataset.family === id,family);
      for (const iframe of await atlas.locator(".stage iframe").elementHandles()) {
        await iframe.scrollIntoViewIfNeeded();
        const preview = await iframe.contentFrame();
        await preview.waitForFunction(() => document.body?.children.length > 0);
        const fits = await preview.evaluate(() => {
          const controls = [...document.querySelectorAll('button,select,input,summary,[tabindex="0"]')].filter(el=>el.getClientRects().length);
          return document.documentElement.scrollWidth <= innerWidth + 1 && controls.every(el=>el.getBoundingClientRect().bottom <= innerHeight + 2);
        });
        assert.ok(fits,await iframe.getAttribute("title") + " clips its initial controls at viewport " + width);
        frameLayouts++;
      }
    }
  }
  assert.equal(frameLayouts,inventory.length*5);
  assert.deepEqual(errors,[]); assert.deepEqual(outbound,[]);
  console.log(exercised.size + " interactive specimens and " + presetCount + " video presets passed in offline Chrome; standalone export, anatomy, navigation, keyboard, reduced motion and four route widths checked; " + frameLayouts + " preview layouts checked.");
} finally {
  await browser.close();
  await rm(scratch,{recursive:true,force:true});
}
