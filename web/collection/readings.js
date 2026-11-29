"use strict";
const FAReadings=(()=>{
  const link=(url,label)=>/^https?:\/\//.test(url||"")?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':"";
  const pretty=s=>s.split("-").map((w,i)=>i?w:w[0].toUpperCase()+w.slice(1)).join(" ");
  const sourceLine=(text,url,label)=>'<figcaption><span>'+esc(text)+'</span>'+link(url,label)+'</figcaption>';
  function sections(row){return row.fields["Section Order"].split(/\s*(?:→|->|>|\|)\s*/).filter(Boolean);}
  function mark(section){
    const key=section.toLowerCase(),lines='<i></i><i></i>';
    if(/compar|matrix/.test(key))return '<div class="wire-table"><span></span><b>Other</b><b>Yours</b>'+Array(2).fill('<span>—</span><span>—</span><span>—</span>').join("")+'</div>';
    if(/pricing|price|tiers/.test(key))return '<div class="wire-cards"><i></i><i></i><i></i></div>';
    if(/form|input|search|capture/.test(key))return '<div class="wire-form"><i></i><b></b></div>';
    if(/cta|purchase|register|contact|join|download|submit/.test(key))return '<div class="wire-action"><i></i></div>';
    if(/faq|agenda|schedule|issues/.test(key))return '<div class="wire-faq"><i></i><i></i><i></i></div>';
    if(/video|mockup|screen|carousel|3d|preview|interactive|teaser/.test(key))return '<div class="wire-media"><i></i></div>';
    if(/grid|cards|listing|icons|categories|logos|sponsor|features|benefits|rating|metrics/.test(key))return '<div class="wire-cards"><i></i><i></i><i></i></div>';
    if(/hero|hook|intro/.test(key))return '<div class="wire-hero"><b></b>'+lines+'</div>';
    return '<div class="wire-lines">'+lines+'</div>';
  }
  function landing(row,mini){
    const parts=sections(row);
    if(mini)return '<div class="mini-wire" aria-hidden="true">'+parts.slice(0,4).map(s=>mark(s)).join("")+'</div>';
    const diagram='<ol class="wire-outline">'+parts.map((s,i)=>'<li><div class="wire-part" aria-hidden="true">'+mark(s)+'</div><span><small aria-hidden="true">'+String(i+1).padStart(2,"0")+'</small><span class="wire-label">'+esc(s)+'</span></span></li>').join("")+'</ol>';
    return '<figure class="layout-pattern"><h2>Page structure</h2>'+diagram+'<figcaption>Archive wireframe drawn from the published section order.</figcaption></figure>';
  }
  function detailRows(rows){
    const entries=rows.filter(([,value])=>value!==null&&value!==undefined&&value!=="");
    return entries.length?'<dl class="reading-facts">'+entries.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl>':"";
  }
  function magicFigure(row,data){
    const recorded=Boolean(data.recording),title=data.heading||row.title;
    const alt='Publisher preview of '+title;
    const media=recorded?'<video muted playsinline preload="none" aria-label="Notification card hover demonstration" poster="library/'+esc(data.poster)+'"><source src="library/'+esc(data.recording)+'" type="video/mp4"></video>':'<img alt="'+esc(alt)+'" src="library/'+esc(data.poster)+'">';
    const caption=recorded?'<figcaption><button class="replay-hover" type="button">Play hover interaction</button>'+link(data.url,"Open live demo")+'</figcaption>':sourceLine("Still from the public demo.",data.url,"Open live demo");
    return '<figure class="media-figure'+(recorded?' has-film':'')+'"><div>'+media+'</div>'+caption+'</figure><p class="reading-note">Preview available here. The implementation is part of Magic UI Pro.</p>';
  }
  function options(values,sel,title){return values.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(title(v))+'</option>').join("");}
  function registryView(registry){
    const groups=[...new Set(registry.flatMap(r=>r.kind==="block"?r.groups:[]))].sort();
    const count=kind=>registry.filter(row=>row.kind===kind).length;
    const query=new URLSearchParams(location.hash.split("?")[1]),item=query.get("entry"),wanted=query.get("category");
    const itemRecord=registry.find(r=>r.id===item);
    const defaultCategory=itemRecord?(itemRecord.kind==="block"?itemRecord.groups[0]:itemRecord.kind):"hero";
    const category=[...groups,"template","style","all"].includes(wanted)?wanted:defaultCategory;
    const rows=registry.filter(r=>category==="all"||r.kind===category||(r.kind==="block"&&r.groups.includes(category)));
    const entry=rows.find(r=>r.id===item)||rows[0],labels={template:"Page templates",style:"Design system",all:"All entries",cta:"Calls to action",faqs:"FAQs"};
    const categories=options(["all",...groups,"template","style"],category,k=>labels[k]||pretty(k));
    const titles=new Map(rows.map(r=>[r.id,r.title]));
    const choices=options([...titles.keys()],entry.id,k=>titles.get(k));
    const image=entry.poster?'<div class="registry-poster"><img src="library/'+esc(entry.poster)+'" alt="'+esc('Published preview of '+entry.title)+'"></div>':"";
    const command='npx shadcn@latest add '+(entry.kind==="style"?entry.url:"@7ovr/"+entry.id);
    return '<section class="registry-reader"><header><h2>Explore the free registry</h2><p>'+count("block")+' blocks · '+count("template")+' page templates · '+count("style")+' design system'+(count("style")===1?"":"s")+'</p></header><div class="registry-filters"><label>Category<select id="registry-category">'+categories+'</select></label><label>Entry<select id="registry-entry">'+choices+'</select></label></div><article aria-live="polite"><h3>'+esc(entry.title)+'</h3><p>'+esc(entry.description)+'</p>'+image+(entry.kind==="style"?'<p class="reading-note">This entry supplies theme tokens. Installing it changes the theme values in your project.</p>':"")+'<div class="registry-actions">'+(entry.live?link(entry.live,"Live preview"):"")+link(entry.url,"Registry JSON")+'</div><details><summary>Install this '+(entry.kind==="style"?"design system":esc(entry.kind))+'</summary><p>For a Base UI project with the 7Ovr registry configured.</p><pre tabindex="0"><code>'+esc(command)+'</code></pre></details></article></section>';
  }
  function bind(row){
    const button=document.querySelector(".replay-hover");
    if(button){
      const video=document.querySelector(".has-film video");
      video.addEventListener("play",()=>{video.controls=true;button.textContent="Pause interaction";});
      video.addEventListener("pause",()=>{button.textContent="Resume interaction";});
      video.addEventListener("ended",()=>{video.controls=false;button.textContent="Replay interaction";});
      button.onclick=async()=>{
        if(!video.paused){video.pause();return;}
        if(video.ended)video.currentTime=0;
        try{await video.play();}catch(error){if(error.name!=="AbortError"){button.textContent="Recording unavailable";button.disabled=true;}}
      };
    }
    const host=document.querySelector(".registry-reader");if(!host)return;
    function change(category,id,focus){
      const [path,values]=location.hash.split("?"),query=new URLSearchParams(values);
      query.set("category",category);if(id)query.set("entry",id);else query.delete("entry");
      history.replaceState(null,"",path+"?"+query);host.outerHTML=registryView(row.registryCatalog.items);bind(row);document.getElementById(focus)?.focus({preventScroll:true});
    }
    host.querySelector("#registry-category").onchange=e=>change(e.target.value,null,"registry-category");
    host.querySelector("#registry-entry").onchange=e=>change(host.querySelector("#registry-category").value,e.target.value,"registry-entry");
  }
  function registryGuide(row,fields){
    const url=fields["Install URL format"],name=fields["Registry name"]||row.title;
    const html='<section class="registry-intro"><h2>Using this registry</h2><p>Open '+link(row.url,name+'’s catalog')+' to choose an item. Its name identifies the files the shadcn CLI can add to your project.</p>'+(url?'<dl class="reading-facts"><div><dt>Item URL format</dt><dd><code>'+esc(url)+'</code></dd></div></dl>':"")+'</section>';
    return {visual:html,description:row.description,used:["Registry name","Install URL format"]};
  }
  function guideline(provider,row){
    const f=row.fields||{},original=row.guidance;
    if(provider==="jakub"&&original){
      const skill=row.group==="Skills";
      return {description:original.purpose,visual:'<section class="guide-reading"><h2>In practice</h2><p>'+esc(original.practice)+'</p><p class="reading-note">'+(skill?'Use this guidance directly. Install the skill only to invoke it from a compatible agent.':'Use this rule during review. To run it automatically, enable the Outtrue plugin in Oxlint.')+'</p>'+link(original.sourceUrl,skill?"Read the full skill":"Read the rule and examples")+'</section>',used:["Where to find it","Listed in","Listed under","Display location","Where it appears"]};
    }
    if(provider==="uupm"){
      const status=f.Status,applies=f["Applies To"],good=f["Code Good"]||f["Code Example Good"],bad=f["Code Bad"]||f["Code Example Bad"];
      const example=(title,value)=>value?'<div><h3>'+title+'</h3><pre tabindex="0"><code>'+esc(value)+'</code></pre></div>':"";
      const show=detailRows([["Use",f.Do],["Avoid",f["Don't"]],["Applies to",applies],["Status",status]]);
      return {description:f.Description||row.description,visual:'<section class="guide-reading"><h2>In practice</h2>'+show+(good||bad?'<div class="guide-examples">'+example("Example",good)+example("Avoid",bad)+'</div>':"")+'</section>',used:["Issue","Guideline","Description","Do","Don't","Applies To","Status","Code Good","Code Bad","Code Example Good","Code Example Bad"]};
    }
    if(provider==="pick-ui-library"){
      const used=["Use cases","Category"];
      return {description:row.description,visual:'<section class="guide-reading"><h2>Using this guidance</h2><p>This entry is part of Emil Kowalski’s <code>pick-ui-library</code> skill. Read the decision here. Add the skill to an agent only to have it make these recommendations in a project.</p></section>',used};
    }
    if(provider==="griffin-design"){
      const parts=(f["Public table of contents"]||"").split(" · ");
      return {description:"Griffin Wooldridge’s guide for designers working with AI tools.",visual:'<section class="guide-reading"><h2>Public outline</h2><ol>'+parts.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol><p class="reading-note">The author offers the full guide through a waitlist.</p></section>',used:["Public table of contents","Full text"]};
    }
  }
  function asset(provider,row){
    if(provider==="uupm"&&row.kind==="layout"&&row.fields?.["Section Order"]){
      const f=row.fields,notes=[["Primary action","Primary CTA Placement"],["Color","Color Strategy"],["Interaction","Recommended Effects"],["Conversion","Conversion Optimization"]];
      return {description:row.description===f["Section Order"]?"":row.description,visual:landing(row,false)+'<section class="pattern-notes"><h2>Design notes</h2>'+detailRows(notes.map(([n,k])=>[n,f[k]]))+'</section>',used:["Pattern Name","Section Order",...notes.map(v=>v[1])]};
    }
    if(provider==="magic-ui"&&row.publicPreview){
      const d=row.publicPreview,family=(row.group||"").replace(/^Pro\s*·\s*/,"");const desc=d.slug==="animated-feature-card-2"?"A stack of notifications slides upward on hover to reveal the next message.":d.heading&&d.heading!==row.title?d.heading :family+" from Magic UI.";
      return {description:desc,visual:magicFigure(row,d),used:[]};
    }
    if(provider==="shadcn"&&row.group==="Registry Directory"){
      return row.registryCatalog?.items.length?{description:"A free collection of Base UI blocks and complete pages for shadcn/ui projects.",visual:registryView(row.registryCatalog.items),used:["Registry name","Install URL format"]}:registryGuide(row,row.fields);
    }
    if(row.kind==="guide"||row.kind==="stack")return guideline(provider,row);
  }
  function thumbnail(provider,row){
    if(provider==="magic-ui"&&row.publicPreview)return '<img class="reading-thumb" alt="" src="library/'+esc(row.publicPreview.poster)+'">';
    if(provider==="uupm"&&row.kind==="layout"&&row.fields?.["Section Order"])return landing(row,true);
    const cover=row.registryCatalog?.items.find(item=>item.poster);
    if(cover)return '<img class="reading-thumb" alt="" src="library/'+esc(cover.poster)+'">';
  }
  return {asset,thumbnail,bind};
})();
