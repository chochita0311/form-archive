import { chromium } from "playwright-core";
import { access, mkdir, mkdtemp, open, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

const root=fileURLToPath(new URL("../",import.meta.url));
const library=path.join(root,"dist/library");
const output=path.join(root,"vendor/component-previews");
const indexFile=path.join(output,"index.json");
const data={window:{}};
vm.runInNewContext(await readFile(path.join(library,"index.js"),"utf8"),data);
const jobs=data.window.FAIndex.list.filter(group=>group.kind==="component").flatMap(group=>group.refs.filter(ref=>ref.preview));
const themes=new Set(["shadcn","astryx","radix-themes","base-ui","number-flow"]);
// Give entrance and typing demos time to show a readable state in a still image.
const revealTime={"blur-fade":1400,"ai-message-feedback":1400,"vapor-smoke-text":2400,"streaming-text":1650,"terminal":1700,"typing-animation":1400};
const loadCache=()=>readFile(indexFile,"utf8").then(JSON.parse).catch(error=>{
  if(error.code!=="ENOENT")throw error;
  return {};
});
await mkdir(output,{recursive:true});


function previewAddress(ref,dark){
  const demo=ref.preview;
  const hash=new URLSearchParams({p:ref.p,m:demo.module,x:demo.export||demo.exportName||"default",compact:"1"});
  if(ref.p==="magic-ui" && ref.id==="text-reveal")hash.delete("compact");
  if(demo.css)hash.set("sheet","1");
  for(const key of ["preset","skin","style"])if(demo[key])hash.set(key,demo[key]);
  if(demo.direction)hash.set("dir",demo.direction);
  if(dark)hash.set("dark","1");
  return pathToFileURL(path.join(library,"preview.html")).href+"#"+hash;
}

// Act on the actual sample and record a second frame only after its accessible state changes.
async function nextState(page,ref){
  const find=selector=>page.locator("#demo").locator(selector).first();
  const pointerSamples=new Set(["glare-hover","interactive-grid-pattern","interactive-hover-button","lens","pointer","smooth-cursor","shimmer-button","interactive-contact-button","liquid-button","liquid-tooltip","magnetic-scatter-text","premium-button","retro-pixel-button","word-magnet"]);
  if(pointerSamples.has(ref.id)){
    const control=find('button:not(:disabled), [role="button"], canvas');
    const target=await control.count()?control:page.locator('#demo > :first-child');
    const box=await target.boundingBox();
    if(!box || !box.width || !box.height)return false;
    await page.mouse.move(box.x+box.width*.36,box.y+box.height*.46,{steps:6});
    await page.mouse.move(box.x+box.width*.66,box.y+box.height*.51,{steps:10});
    await page.waitForTimeout(ref.id==="liquid-tooltip"?650:330);
    return true;
  }
  if(ref.p==="magic-ui" && ref.id==="text-reveal"){
    await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.78));
    await page.waitForTimeout(200);return true;
  }
  if(ref.id==="button"){
    const button=find("button:not(:disabled)");
    if(!await button.isVisible())return false;
    await button.hover();await page.mouse.down();await page.waitForTimeout(150);return true;
  }
  if(["tooltip","hover-card","context-menu"].includes(ref.id)){
    const trigger=find('button,a,[data-slot$="trigger"],[data-radix-collection-item],[data-state="closed"]');
    if(!await trigger.isVisible())return false;
    if(ref.id==="context-menu")await trigger.click({button:"right"});else await trigger.hover();
    return page.locator('[role="tooltip"],[role="menu"],[data-slot="hover-card-content"],[data-side][data-state="open"]').first().waitFor({state:"visible",timeout:1250}).then(()=>true,()=>false);
  }
  if(!/^(accordion|collapsible|checkbox|switch|toggle|toggle-group|slider|tabs|segmented-control|radio-group|dialog|alert-dialog|popover|dropdown-menu|select|drawer|navigation-menu|menubar|combobox|disclosure|accordion-item)$/.test(ref.id) && !await find('[role="tab"][aria-selected="false"]').count())return false;
  let el,attr;
  if(ref.id==="slider"){
    el=find('[role="slider"],input[type="range"]');
    if(!await el.count())return false;
    const get=()=>el.evaluate(n=>n.getAttribute("aria-valuenow")||n.value);
    const before=await get();
    await el.focus();
    for(let i=0;i<12;i++)await el.press("ArrowRight");
    if(await get()===before)await el.press("Home");
    return await get()!==before;
  }
  if(["tabs","radio-group","segmented-control"].includes(ref.id) || await find('[role="tab"][aria-selected="false"]').count()){
    el=find('[role="tab"][aria-selected="false"],[role="radio"][aria-checked="false"],input[type="radio"]:not(:checked)');
    if(!await el.count())return false;
    attr=(await el.getAttribute("role"))==="tab"?"aria-selected":"aria-checked";
  } else if(["toggle","toggle-group"].includes(ref.id)){
    el=find("button[aria-pressed]");
    attr="aria-pressed";
  } else if(["switch","checkbox"].includes(ref.id)){
    el=find('[role="'+ref.id+'"],input[type="checkbox"]');
    attr="aria-checked";
  } else {
    el=find('[aria-expanded="false"],[aria-haspopup="dialog"],[aria-haspopup="menu"],[aria-expanded="true"]');
    attr="aria-expanded";
  }
  if(!await el.count() || !await el.isEnabled())return false;
  const target=await el.elementHandle();
  const read=()=>target.evaluate((n,a)=>n.getAttribute(a) ?? n.checked ?? n.dataset.state,attr);
  const before=await read();
  // No iframe can steal focus on the collection page. These actions run in a separate offline capture.
  const box=await el.boundingBox();
  if(box && box.width>0 && box.height>0)await el.click({timeout:1000}).catch(()=>el.evaluate(n=>n.click()));
  else await el.evaluate(n=>n.click());
  await page.waitForTimeout(220);
  return await read()!==before || await page.locator('[role="dialog"]:visible,[role="menu"]:visible,[role="listbox"]:visible').count()>0;
}

const lockPath=path.join(root,"vendor/.component-preview-capture.lock");
const lock=await open(lockPath,"wx");
let staging,browser;
try{
  const cached=await loadCache(),shots={},failures=[];
  staging=await mkdtemp(path.join(root,"vendor/.component-preview-capture-"));
  browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
  const ctx=await browser.newContext({viewport:{width:360,height:180},offline:true,reducedMotion:"reduce",deviceScaleFactor:2});
  let cursor=0,done=0;
  await Promise.all(Array.from({length:5},async()=>{
    const page=await ctx.newPage();
    page.setDefaultTimeout(4000);
    while(cursor<jobs.length){
      const ref=jobs[cursor++],key=ref.p+"/"+ref.id;
      try{
        if(!process.argv.includes("--refresh") && cached[key]?.signature===ref.preview.signature){
          const present=await Promise.all(Object.values(cached[key].images).map(file=>access(path.join(output,file)).then(()=>true,()=>false)));
          if(present.every(Boolean)){shots[key]=cached[key];continue;}
        }
        const images={};
        for(const mode of (themes.has(ref.p)||ref.preview.skin==="slider"?["light","dark"]:["light"])){
          await page.mouse.up();await page.mouse.move(0,0);
          await page.goto("about:blank");
          await page.emulateMedia({colorScheme:mode});
          await page.goto(previewAddress(ref,mode==="dark"));
          await page.locator("#demo > *").first().waitFor({state:"attached"});
          if(await page.locator("[data-preview-error]").count())throw Error("Preview did not mount");
          await page.addStyleTag({content:"body.compact #demo{pointer-events:auto}"});
          await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
          if(ref.p==="magic-ui" && ref.id==="video-text")
            await page.waitForFunction(()=>document.querySelector("video")?.readyState>=2);
          if(ref.p==="magic-ui" && ref.id==="text-reveal")
            await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.3));
          if(ref.p==="rareui" && ref.id==="liquid-wave"){
            const canvas=page.locator("#demo canvas");
            await canvas.waitFor();
            const area=await canvas.boundingBox();
            await page.mouse.move(area.x+area.width*.2,area.y+area.height*.5);
            await page.mouse.move(area.x+area.width*.8,area.y+area.height*.5,{steps:16});
          }
          await page.waitForTimeout(revealTime[ref.id]??180);
          const filename=key.replace(/[^a-z0-9-]+/gi,"--")+"-"+ref.preview.signature+"-"+mode;
          images[mode]=filename+".jpg";
          await page.screenshot({path:path.join(staging,images[mode]),type:"jpeg",quality:90,timeout:6500});
          if(await nextState(page,ref)){
            const image=await page.screenshot({type:"jpeg",quality:90,timeout:6500});
            if(!image.equals(await readFile(path.join(staging,images[mode])))){
              images[mode+"Active"]=filename+"-active.jpg";
              await writeFile(path.join(staging,images[mode+"Active"]),image);
            }
          }
        }
        shots[key]={signature:ref.preview.signature,images};
      }catch(error){failures.push([key,String(error.message).split("\n")[0]]);}
      finally{if(++done%100===0)console.log(done+" / "+jobs.length);}
    }
    await page.close();
  }));
  console.log(Object.keys(shots).length+" captured, "+failures.length+" failed",failures);
  if(failures.length)throw Error("Capture incomplete. The previous image index is intact.");
  for(const name of await readdir(staging))await rename(path.join(staging,name),path.join(output,name));
  const sorted=Object.fromEntries(Object.entries(shots).sort(([a],[b])=>a.localeCompare(b)));
  await writeFile(path.join(staging,"index.json"),JSON.stringify(sorted,null,2)+"\n");
  await rename(path.join(staging,"index.json"),indexFile);
  const used=new Set(Object.values(shots).flatMap(row=>Object.values(row.images)));
  const old=new Set(Object.values(cached).flatMap(row=>Object.values(row.images)));
  for(const name of old)if(!used.has(name) && /^[a-z0-9-]+\.jpg$/.test(name))await rm(path.join(output,name),{force:true});
}finally{
  try{await browser?.close();}finally{
    if(staging)await rm(staging,{recursive:true,force:true});
    await lock.close();await rm(lockPath,{force:true});
  }
}
