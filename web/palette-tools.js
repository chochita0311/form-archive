import Color from "colorjs.io";
import parseCSS from "postcss/lib/parse";
import valueParser from "postcss-value-parser";

const tailwindSteps = [50,100,200,300,400,500,600,700,800,900,950];
const round = (value,digits) => Number(value.toFixed(digits));

function formatColor(color,format) {
  if(format==="hex")return color.to("srgb").toGamut({method:"css"}).toString({format:"hex",collapse:false});
  return color.to("oklch").toString({precision:6,inGamut:false});
}

export function makeScale(value,steps,space) {
  const seed=new Color(value).to("oklch");
  if(seed.alpha!==1 || !Number.isFinite(seed.coords[0]))throw new Error("Use an opaque base color for the scale.");
  if(!Number.isInteger(steps) || steps<3 || steps>16)throw new Error("Choose between 3 and 16 steps.");
  const [lightness,chroma,hue]=seed.coords;
  const anchor=Math.max(0,Math.min(steps-1,Math.round((.98-lightness)/.86*(steps-1))));
  return Array.from({length:steps},(_,i)=>{
    const lighter=i<anchor;
    const distance=i===anchor?0:lighter?(anchor-i)/anchor:(i-anchor)/(steps-1-anchor);
    const light=lightness+((lighter ? .98 : .12)-lightness)*distance;
    const color=new Color("oklch",[light,(chroma||0)*(1-.6*distance),hue||0]).toGamut({space,method:"css"});
    return {step:steps===11?tailwindSteps[i]:i+1,color,base:i===anchor};
  });
}

// Parse declaration values so selectors, quoted strings, comments and URL fragments survive conversion.
export function convertCSS(css,format) {
  const root=parseCSS(css,{from:undefined}),colors=new Map();
  root.walkDecls(declaration=>{
    const original=declaration.raws.value?.raw ?? declaration.value;
    const value=valueParser(original);
    let changed=false;
    value.walk(node=>{
      const name=node.value.toLowerCase();
      if(node.type==="function" && name==="url")return false;
      const literal=node.type==="word" && /^#[\da-f]{3,8}$/i.test(name);
      const fn=node.type==="function" && /^(rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)$/.test(name);
      if(!literal && !fn)return;
      const text=valueParser.stringify(node);
      let converted;
      try { converted=formatColor(new Color(text),format); } catch { return false; }
      colors.set(text,converted);
      node.type="word";node.value=converted;delete node.nodes;
      changed=true;
      return false;
    });
    if(changed){
      declaration.value=value.toString();
      delete declaration.raws.value;
    }
  });
  return {css:root.toString(),colors};
}

const defaults={color:"#635bce",steps:11,space:"srgb",against:"#ffffff"};
let draft={...defaults},cssDraft="",cssFormat="oklch";
function exportButton() {
  return '<button type="button" class="tool-copy">Copy CSS</button>';
}
function copyAction(button,getValue) {
  button.onclick=async()=>{
    try {await copyText(getValue());announce("CSS copied.");}
    catch(error){announce(error.message);}
  };
}
function bindCreate(host,params) {
  if(params.has("color"))draft={...defaults,color:params.get("color"),steps:Number(params.get("steps")||11),space:params.get("space")==="p3"?"p3":"srgb",against:/^#[0-9a-f]{6}$/i.test(params.get("against")||"")?params.get("against"):defaults.against};
  host.innerHTML='<div class="maker-controls"><label>Base color<input id="maker-color" type="text" spellcheck="false" autocomplete="off" aria-describedby="maker-error"></label><label>Steps<input id="maker-steps" type="number" min="3" max="16" step="1" aria-describedby="maker-error"></label><label>Color space<select id="maker-space" aria-label="Color space"><option value="srgb">sRGB</option><option value="p3">Display P3</option></select></label></div>'+
    '<p class="tool-error" id="maker-error" role="status"></p><div class="maker-result"><div class="scale-heading"><h2>Generated scale</h2><label>Contrast against <input type="color" id="maker-against"></label></div><div class="generated-scale"></div><p class="scale-caption">WCAG 2 contrast ratios appear below each shade.</p><div class="scale-heading"><h2>CSS variables</h2>'+exportButton()+'</div><pre tabindex="0" class="tool-output"></pre></div>';
  const color=host.querySelector("#maker-color"),steps=host.querySelector("#maker-steps"),space=host.querySelector("#maker-space");
  const against=host.querySelector("#maker-against"),error=host.querySelector("#maker-error"),result=host.querySelector(".maker-result"),code=host.querySelector("pre");
  color.value=draft.color;steps.value=draft.steps;space.value=draft.space;against.value=draft.against;
  function update(event){
    const count=steps.valueAsNumber;
    const invalidSteps=!steps.validity.valid || !Number.isInteger(count);
    try{
      if(invalidSteps)throw new Error("Choose between 3 and 16 steps.");
      const scale=makeScale(color.value.trim(),count,space.value);
      const background=new Color(against.value);
      const declarations=[];
      const preview=host.querySelector(".generated-scale");
      preview.replaceChildren();
      for(const {step,color:shade,base} of scale){
        const css=formatColor(shade,"oklch");
        declarations.push("  --color-"+step+": "+css+";");
        const button=document.createElement("button");
        button.type="button";button.dataset.color=css;
        button.title=(base?"Base color · ":"")+"Copy "+css;
        button.setAttribute("aria-label","Copy "+(base?"base shade ":"shade ")+step+", "+css);
        const chip=document.createElement("i"),stop=document.createElement("b"),ratio=document.createElement("small");
        chip.style.background=css;stop.textContent=step;ratio.textContent=round(shade.contrast(background,"WCAG21"),2)+":1";
        if(base)button.dataset.base="";
        button.append(chip,stop,ratio);preview.append(button);
      }
      code.textContent=":root {\n"+declarations.join("\n")+"\n}";
      result.hidden=false;error.textContent="";
      color.removeAttribute("aria-invalid");steps.removeAttribute("aria-invalid");
      draft={color:color.value,steps:count,space:space.value,against:against.value};
      if(event){
        const p=new URLSearchParams({color:draft.color,steps:String(count),space:draft.space,against:draft.against});
        current.params=p;
        history.replaceState(null,"","#/palettes/create?"+p);
      }
    }catch(e){
      result.hidden=true;
      (invalidSteps?steps:color).setAttribute("aria-invalid","true");
      error.textContent=invalidSteps?e.message:"Enter an opaque CSS color, such as #635bce or oklch(55% 0.16 285).";
    }
  }
  host.addEventListener("input",update);
  copyAction(host.querySelector(".tool-copy"),()=>code.textContent);
  update();
}
function bindConvert(host) {
  host.innerHTML='<label class="css-input-label" for="convert-input">Stylesheet</label><textarea id="convert-input" spellcheck="false" placeholder=":root { --accent: #635bce; }"></textarea><div class="convert-controls"><label>Output format<select id="convert-format" aria-label="Output format"><option value="oklch">OKLCH</option><option value="hex">HEX (sRGB)</option></select></label><span id="convert-status" role="status"></span></div><div class="convert-result" hidden><div class="converted-chips"></div><div class="scale-heading"><h2>Converted CSS</h2>'+exportButton()+'</div><pre class="tool-output" tabindex="0"></pre></div>';
  const field=host.querySelector("textarea"),format=host.querySelector("select"),status=host.querySelector("#convert-status");
  const result=host.querySelector(".convert-result"),code=host.querySelector("pre"),chips=host.querySelector(".converted-chips");
  field.value=cssDraft;format.value=cssFormat;
  function update(){
    cssDraft=field.value;cssFormat=format.value;
    field.removeAttribute("aria-invalid");result.hidden=true;
    if(!cssDraft.trim()){status.textContent="";return;}
    try{
      const converted=convertCSS(cssDraft,cssFormat);
      if(!converted.colors.size){status.textContent="No HEX values or CSS color functions found.";return;}
      chips.replaceChildren();
      for(const [input,output] of converted.colors){
        const button=document.createElement("button");
        button.type="button";button.dataset.color=output;button.title=input+" → "+output;
        button.setAttribute("aria-label","Copy "+output);
        button.style.background=output;chips.append(button);
      }
      code.textContent=converted.css;result.hidden=false;
      status.textContent=converted.colors.size+(converted.colors.size===1?" color":" colors");
    }catch(error){
      field.setAttribute("aria-invalid","true");
      status.textContent=error.line?"Line "+error.line+" · "+error.reason:"Check the CSS syntax.";
    }
  }
  field.oninput=format.onchange=update;
  copyAction(host.querySelector(".tool-copy"),()=>code.textContent);
  update();
}
export function render(mode,params) {
  const creating=mode==="create";
  updateNav("palettes","",creating?"Create palette":"Convert CSS");
  const tabs=[["create","Create palette"],["convert","Convert CSS"]];
  main.innerHTML='<header class="catalog-heading directory-heading"><h1>Palette tools</h1><p class="collection-intro">'+(creating?'Build a scale from a HEX or OKLCH color.':'Paste a stylesheet to convert HEX values and CSS color functions.')+'</p></header><nav class="tool-tabs" aria-label="Palette tools">'+tabs.map(([id,label])=>'<a href="#/palettes/'+id+'"'+(mode===id?' aria-current="page"':'')+'>'+label+'</a>').join("")+'</nav><section class="palette-workbench"></section>';
  const host=main.querySelector(".palette-workbench");
  if(creating)bindCreate(host,params);else bindConvert(host);
}
