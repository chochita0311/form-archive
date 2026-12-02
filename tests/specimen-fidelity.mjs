import assert from "node:assert/strict";

async function checkGalleryDetails(page,open,select){
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:810});
    await open("#/browse?from=base-ui");
    const group=page.locator("#catalog-group");
    await group.click();
    const list=page.getByRole("listbox",{name:"Group",exact:true});
    const option=list.getByRole("option",{name:"Components",exact:true});
    assert.ok(await option.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getClientRects().length===1;}));
    const closed=await group.boundingBox(),menu=await list.boundingBox();
    assert.ok(menu.width>closed.width && menu.x>=0 && menu.x+menu.width<=width);
    await group.press("Escape");
    const chart=await select("component-chart","shadcn/base","chart-demo");
    const bars=chart.locator("path.recharts-rectangle");
    await bars.first().waitFor({state:"attached"});
    const card=await chart.locator('[data-slot="card"]').boundingBox();
    assert.ok(card.width>=Math.min(width-64,320));
    const mobile=chart.getByRole("button",{name:/Mobile/});
    await mobile.click();
    assert.equal(await mobile.getAttribute("data-active"),"true");
    assert.equal(await bars.count(),30);
  }
  await open("#/asset/cmdk-use-command-state");
  const command=page.frameLocator("#official-preview iframe"),search=command.getByRole("combobox");
  await search.fill("missing command");
  await command.getByText(/No results found for.*missing command/).waitFor();
  await search.fill("export");await search.press("Enter");
  await command.getByText("Selected Export PDF").waitFor();
  for(const [example,count,label] of [["showcase-context-menu-item-default",4,"With icons"],["example-context-menu-item-basic",3,"Text only"]]){
    const context=await select("component-context-menu-item","astryx/astryx",example);
    await page.getByRole("link",{name:label,current:"page",exact:true}).waitFor();
    await context.getByText("Right-click this area",{exact:true}).click({button:"right"});
    await context.getByRole("menuitem").first().waitFor();
    assert.equal(await context.getByRole("menuitem").count(),count);
    assert.equal(await context.locator('[role="menuitem"] svg').count(),count===4?4:0);
  }
  const blur=await select("magic-ui-blur-fade","magic-ui/original","blur-fade-text-demo-2");
  for(let i=0;i<2;i++){
    await blur.getByText(/Hello World/).first().waitFor();
    const before=await blur.evaluate(()=>performance.timeOrigin);
    await page.getByRole("button",{name:"Replay animation"}).click();
    await blur.waitForFunction(origin=>performance.timeOrigin!==origin && !!document.querySelector("#demo > *"),before);
  }
  await open("#/asset/mobbin-mobbin-web-accordion-table");
  const table=page.frameLocator(".gallery-study iframe");
  await table.getByRole("button",{name:"Proof set"}).click();
  await table.getByText(/Three A5 proofs/).waitFor();
  await open("#/asset/aceternity-ui-3d-pin");
  const pin=page.frameLocator(".gallery-study iframe").getByRole("button");
  await pin.press("Enter");assert.equal(await pin.getAttribute("aria-pressed"),"true");
  await page.getByRole("button",{name:"Load source",exact:true}).waitFor();
}

async function checkBaseUIField(page, select) {
  const stage=page.locator("#official-preview"), chooser=page.locator("#example-index");
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800});
    await select("component-autocomplete","base-ui/original","auto-highlight/tailwind");
    const trigger=page.getByRole("button",{name:"All examples"});
    await trigger.click();
    const choices=chooser.locator(".chooser-options");
    assert.equal(await choices.getByRole("button").count(),10);
    assert.ok((await choices.boundingBox()).width<=390);
    assert.equal(await page.getByRole("heading",{name:"Reference details"}).count(),0);
    assert.equal(await page.getByText("This tab only",{exact:true}).count(),0);
    for(const [style,id] of [["Tailwind","tailwind"],["CSS Modules","css-modules"]]){
      await page.getByRole("link",{name:style,exact:true}).click();
      const el=stage.locator("iframe");
      await page.waitForFunction(key=>document.querySelector("#official-preview")?.dataset.example==="auto-highlight/"+key,id);
      const frame=await (await el.elementHandle()).contentFrame();
      const input=frame.getByRole("combobox");
      await input.waitFor();
      for(const mode of ["dark","light"]){
        // The archive appearance may differ from the system preference.
        if(await page.locator("html").getAttribute("data-theme")!==mode)await page.locator("#theme-toggle").click();
        await page.emulateMedia({colorScheme:mode==="dark"?"light":"dark"});
        await frame.waitForFunction(value=>{
          const html=document.documentElement, label=document.querySelector("label");
          if(html.dataset.appearance!==value || !label)return false;
          const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
          const lightness=color=>{
            ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
            const rgb=Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
            return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
          };
          const ink=lightness(getComputedStyle(label).color),paper=lightness(getComputedStyle(html).backgroundColor);
          return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05)>=4.5;
        },mode);
      }
      if(id==="css-modules"){
        const source=page.locator("#source-file");
        await source.selectOption({label:"index.module.css"});
        await page.locator("#source-code").getByText(/@media \(prefers-color-scheme: dark\)/).waitFor({state:"attached"});
      }
      await page.waitForFunction(()=>document.querySelector("#official-preview")?.style.getPropertyValue("--field-height"));
      const closed=await stage.boundingBox();
      assert.ok(closed.width<=610 && closed.height<170);
      await input.fill("e");
      await frame.waitForFunction(()=>{
        const box=document.querySelector('[role="listbox"]')?.getBoundingClientRect();
        const field=document.querySelector('[role="combobox"]').getBoundingClientRect();
        return box && box.height>160 && box.top>=field.bottom && box.bottom<=innerHeight;
      });
      await input.fill("feat");
      await frame.getByRole("option",{name:"feature",exact:true}).click();
      assert.equal(await input.inputValue(),"feature");
      await page.waitForFunction(h=>Math.abs(document.querySelector("#official-preview").offsetHeight-h)<2,closed.height);
      if(id==="tailwind"){
        const editor=page.locator(".preview-editor");
        await editor.locator("summary").click();
        await editor.getByRole("textbox").fill("#demo { padding: 12px; }");
        await editor.getByRole("button",{name:"Apply CSS"}).click();
        await frame.waitForFunction(()=>getComputedStyle(document.querySelector("#demo")).padding==="12px");
        await editor.getByRole("button",{name:"Reset",exact:true}).click();
        await page.waitForFunction(h=>Math.abs(document.querySelector("#official-preview").offsetHeight-h)<2,closed.height);
        await editor.locator("summary").click();
      }
    }
    await choices.getByRole("button",{name:"Fuzzy matching"}).click();
    await page.waitForFunction(()=>location.hash.includes("fuzzy-matching%2Fcss-modules"));
    assert.equal(await trigger.getAttribute("aria-expanded"),"true");
    await trigger.click();
    assert.equal(await chooser.isVisible(),false);
  }
  for(const [provider,style,example] of [
    ["astryx","astryx","showcase-switch-default"],
    ["shadcn","radix","switch-demo"],
    ["radix-primitives","original","Switch/css"],
    ["radix-themes","original","hero-1"]
  ]){
    const frame=await select("component-switch",provider+"/"+style,example);
    const toggle=frame.getByRole("switch").first();
    await toggle.waitFor();
    await page.waitForFunction(()=>document.querySelector("#official-preview").style.getPropertyValue("--field-height"));
    const bounds=await stage.boundingBox();
    assert.ok(bounds.width<=610 && bounds.height<220);
    const previous=await toggle.isChecked();
    await toggle.click();
    assert.notEqual(await toggle.isChecked(),previous);
  }
  await page.emulateMedia({colorScheme:"light"});
}

// Enter via the local catalog so sizing, iframe permissions and theme delivery
// match what a reader sees. A standalone preview URL bypasses those boundaries.
export async function checkSpecimenFidelity(page, open) {
  async function select(asset, implementation, example) {
    await open("#/asset/" + asset + "?" + new URLSearchParams({impl:implementation,example}));
    const element = page.locator('#official-preview[data-example="' + example + '"] iframe');
    await element.waitFor();
    return (await element.elementHandle()).contentFrame();
  }
  await checkBaseUIField(page,select);
  await checkGalleryDetails(page,open,select);
  const numberFlow = (framework, example) => select(
    "number-flow-number-flow" + (example === "grouping" ? "-group" : ""),
    "number-flow/" + framework, (framework === "original" ? "" : framework+"-") + example
  );
  for (const framework of ["vue","svelte","vanilla"]) {
    const tag = framework === "vanilla" ? "number-flow" : "number-flow-" + framework;
    const activity = await numberFlow(framework,"activity");
    const likes = activity.locator(tag).nth(2), like = activity.getByRole("button").nth(1);
    await likes.waitFor();
    const before = await likes.evaluate(el=>el._data.value);
    await like.click();
    await activity.waitForFunction(([selector,value])=>document.querySelectorAll(selector)[2]._data.value===value,[tag,before+1]);
    await like.click();
    assert.equal(await likes.evaluate(el=>el._data.value),before);
    const clock = await numberFlow(framework,"countdown");
    await clock.waitForFunction(selector=>document.querySelectorAll(selector)[2]?._data.value===59,tag);
    const group = await numberFlow(framework,"grouping");
    await group.getByRole("button",{name:"Change value"}).press("Enter");
    assert.deepEqual(await group.locator(tag).evaluateAll(nodes=>nodes.map(el=>el._data.value)),[41.75,-.3912]);
    if (framework === "vanilla") continue;
    const input = await numberFlow(framework,"input");
    await input.locator("button").last().click();
    assert.equal(await input.locator(tag).evaluate(node=>node._data.value),1);
  }
  for (const [width,height] of [[390,667],[1280,730]]) {
    await page.setViewportSize({width,height});
    const hero = await numberFlow("original","hero");
    const shuffle = hero.getByRole("button",{name:"Shuffle"});
    assert.ok(await shuffle.evaluate(el=>{
      const label=document.createRange();label.selectNode(el.lastChild);
      const icon=el.querySelector("svg").getBoundingClientRect(),text=label.getBoundingClientRect();
      return text.x>=icon.right && text.top<icon.bottom && text.bottom>icon.top;
    }));
    const digits=hero.locator("number-flow-react");
    assert.ok(await digits.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=44));
    assert.equal(await hero.locator("header p").count(),0);
    for(let sample=0;sample<9;sample++){
      await shuffle.click();
      assert.ok(await digits.evaluate(el=>{const rect=el.getBoundingClientRect();return rect.left>=0 && rect.right<=innerWidth;}));
    }
    const suffix = await numberFlow("original","suffix");
    const stage = suffix.locator(".Demo"), price = suffix.locator("number-flow-react");
    const rect = await stage.boundingBox();
    assert.ok(rect.width > 280, "price panel uses the available column");
    for (const amount of [15,50,3]) {
      await suffix.getByRole("button",{name:"Change price"}).press("Space");
      assert.equal(await price.evaluate(el=>el._data.value),amount);
      assert.deepEqual(await stage.boundingBox(),rect);
    }
    const motion = await numberFlow("original","motion-for-react");
    const cycle = motion.getByRole("button",{name:"Change value"});
    await page.emulateMedia({reducedMotion:"no-preference"});
    const bounds = await cycle.boundingBox();
    const badge = motion.locator(".flow-cycle .inline-flex");
    const positiveWidth = (await badge.boundingBox()).width;
    await cycle.click();
    assert.equal(await motion.locator("number-flow-react").evaluate(el=>el._data.value),-.3912);
    const edges = await cycle.evaluate(async el=>{
      const widths=[];
      for(let i=0;i<12;i++){await new Promise(resolve=>setTimeout(resolve,80));widths.push(el.getBoundingClientRect().width);}
      return widths;
    });
    assert.ok(edges.every(width=>Math.abs(width-bounds.width)<1));
    assert.ok((await badge.boundingBox()).width>positiveWidth);
    assert.deepEqual(await cycle.boundingBox(),bounds);
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await motion.locator("output").count(),0);
    const theme = await page.locator("html").getAttribute("data-theme");
    assert.equal(await motion.locator("html").getAttribute("data-appearance"),theme);
    await page.locator("#theme-toggle").click();
    await motion.waitForFunction(old=>document.documentElement.dataset.appearance!==old,theme);
    await page.locator("#theme-toggle").click();

    for (const [id,last,count] of [
      ["showcase-base-typeahead-custom-search-bar","Nuxt",8],
      ["example-base-typeahead-custom-search-bar","Next.js",3]
    ]) {
      const frame=await select("component-base-typeahead","astryx/astryx",id);
      const field=frame.getByRole("combobox"), list=frame.getByRole("listbox");
      await field.click();
      await list.waitFor();
      assert.equal(await frame.getByRole("option").count(),count);
      assert.ok(await field.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        const popup=document.querySelector('[role="listbox"]').getBoundingClientRect();
        return popup.top>=rect.bottom && popup.bottom<=innerHeight && document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===el;
      }));
      const finalOption=frame.getByRole("option").last();
      assert.ok((await finalOption.innerText()).includes(last));
      await finalOption.click();
      await list.waitFor({state:"hidden"});
      await field.fill("zzzz");
      await frame.getByText("No results found",{exact:true}).first().waitFor();
      await field.press("Escape");
      await list.waitFor({state:"hidden"});
    }
    const menu = await select("component-base-typeahead","astryx/astryx","example-base-typeahead-menu");
    const input = menu.getByRole("combobox");
    await input.fill("pri");
    async function verifyInputVisible(popup) {
      await popup.waitFor();
      const field = await input.boundingBox(), panel = await popup.boundingBox();
      assert.ok(panel.y>=field.y+field.height, "filter and editor have separate hit targets");
      assert.ok(await input.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;}));
    }
    await verifyInputVisible(menu.getByRole("listbox"));
    await menu.getByRole("option",{name:/Priority/}).click();
    await verifyInputVisible(menu.getByRole("dialog",{name:"Priority filter"}));
    await menu.getByRole("radio",{name:"Low",exact:true}).click();
    await menu.getByRole("button",{name:"Apply"}).click();
    const applied = menu.getByRole("button",{name:"Priority: Low"});
    await applied.click();
    await menu.getByRole("radio",{name:"Low",exact:true}).press("Escape");
    assert.equal(await applied.evaluate(el=>el===document.activeElement),true);
    const editor = page.locator(".preview-editor");
    await editor.locator("summary").click();
    const field = editor.getByRole("textbox");
    const initial=await menu.locator("#demo").evaluate(el=>"#demo { padding: "+getComputedStyle(el).padding+"; }");
    assert.equal(await field.inputValue(),initial);
    assert.ok((await field.boundingBox()).height<44);
    await field.fill(Array(10).fill("#demo { color: red; }").join("\n"));
    assert.ok((await field.boundingBox()).height>150);
    await editor.getByRole("button",{name:"Reset",exact:true}).click();
    assert.equal(await field.inputValue(),initial);
    assert.ok((await field.boundingBox()).height<44);
    const stories = page.locator(".reference-disclosures details").filter({hasText:"Storybook"});
    await stories.locator("summary").click();
    assert.equal(await stories.getByRole("link").count(),10);
    assert.ok((await stories.getByRole("link").allTextContents()).every(label=>!label.includes("↗")));
  }
  for(const id of ["demo","lazy"]){
    const wave=await select("rareui-liquid-wave","rareui/original",id);
    const canvas=wave.locator("canvas");
    await canvas.scrollIntoViewIfNeeded();
    const area=await canvas.boundingBox();
    assert.ok(area.width>150 && area.height>140,"Liquid Wave has a drawable surface");
    await page.mouse.move(area.x+area.width*.2,area.y+area.height*.5);
    await page.mouse.move(area.x+area.width*.76,area.y+area.height*.5,{steps:18});
    const shot=await page.locator("#official-preview iframe").screenshot();
    const color=await page.evaluate(async bytes=>{
      const image=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:"image/png"}));
      const ctx=new OffscreenCanvas(100,48).getContext("2d");
      ctx.drawImage(image,0,0,100,48);image.close();
      const pixels=ctx.getImageData(0,0,100,48).data;
      let tinted=0;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i]>pixels[i+1]+18)tinted++;
      return tinted;
    },[...shot]);
    assert.ok(color>40,"the pointer paints the wave, including the lazy-loaded example");
    const file=page.locator("#source-file"), width=(await file.boundingBox()).width;
    assert.ok(width<220);
    await file.click();
    const options=page.locator("#archive-picker-list");
    assert.equal(await options.locator("[title]").count(),0);
    assert.equal(await options.locator("small").count(),2,"only the two index.ts files need folder names");
    assert.ok((await options.boundingBox()).width<240);
    await options.getByRole("option",{name:"components/shitui/LiquidWave/LiquidWave.tsx",exact:true}).click();
    await page.locator("#source-code").getByText(/WebGLRenderer/).first().waitFor({state:"attached"});
    assert.equal((await file.boundingBox()).width,width);
  }
  const form = await select("component-form","base-ui/original","hero/css-modules");
  await form.getByRole("button",{name:"Submit"}).click();
  await form.getByText("The example domain is not allowed").waitFor();
  const combo = await select("component-combobox","shadcn/radix","registry-example");
  await combo.locator("#framework").click();
  await combo.getByRole("option",{name:"Astro",exact:true}).click();
  await combo.locator('button[form="form-with-combobox"]').click();
  await combo.getByText("You selected Astro as your framework.").waitFor();
  const tabs = await select("component-tabs","radix-primitives/original","source-vertical-2");
  await tabs.getByRole("tab",{name:"One"}).press("ArrowDown");
  await tabs.getByRole("tabpanel",{name:"Two"}).waitFor();
  const alignment = await select("component-toggle-group","radix-primitives/original","source-ensuring-there-is-always-a-value-2");
  const center = alignment.getByRole("radio",{name:"Align center"});
  await center.click();
  await center.click();
  assert.equal(await center.getAttribute("aria-checked"),"true");
  const separators = await select("component-separator","radix-themes/original","color-4");
  const lines = separators.locator(".rt-Separator");
  await lines.first().waitFor();
  const colors = await lines.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return rect.width > 100 && rect.height > 0 ? getComputedStyle(node).backgroundColor : null;
  }));
  assert.equal(colors.length,4);
  assert.ok(!colors.includes(null) && new Set(colors).size === 4);
  const reset = await select("radix-themes-reset","radix-themes/original","image-28");
  const photo = reset.locator("img.rt-reset");
  await photo.waitFor();
  await photo.evaluate(img => img.decode());
  assert.ok(await photo.evaluate(img => img.currentSrc.includes("/media/") && img.naturalWidth === 900 && img.clientWidth > 100));
}
