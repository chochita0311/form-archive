"use strict";
const FAReadings=(()=>{
  const link=(url,label)=>/^https?:\/\//.test(url||"")?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':"";
  const pretty=s=>s.split("-").map((w,i)=>i?w:w[0].toUpperCase()+w.slice(1)).join(" ");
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
  function publisherPreview(){
    return '<section class="publisher-preview" aria-label="Publisher preview"><div class="publisher-toolbar"><span>Original demo · <strong>Magic UI Pro</strong></span><button type="button" aria-expanded="false" aria-controls="publisher-stage">Load live demo</button></div><p role="status"></p><div id="publisher-stage"></div></section>';
  }
  function studyFrame(row, mini=false){
    return '<iframe class="gallery-study-frame" data-appearance sandbox="allow-scripts" '+(mini?'inert tabindex="-1" aria-hidden="true" loading="lazy"':'title="'+esc(row.title)+' — Form Archive study"')+' src="library/'+esc(row.studyFile)+(mini?'#thumbnail':'')+'"></iframe>';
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
    return '<section class="registry-reader"><header><h2>Explore the free registry</h2><p>'+count("block")+' blocks · '+count("template")+' page templates · '+count("style")+' design system'+(count("style")===1?"":"s")+'</p></header><div class="registry-filters"><label>Category<select id="registry-category">'+categories+'</select></label><label>Entry<select id="registry-entry">'+choices+'</select></label></div><article aria-live="polite"><h3>'+esc(entry.title)+'</h3><p>'+esc(entry.description)+'</p>'+image+(entry.kind==="style"?'<p class="reading-note">This entry supplies theme tokens. Installing it changes the theme values in your project.</p>':"")+'<div class="registry-actions">'+(entry.live?link(entry.live,"Live preview"):"")+link(entry.url,"Registry JSON")+'</div><details><summary>Install this '+(entry.kind==="style"?"design system":esc(entry.kind))+'</summary><p>For a Base UI project with the 7Ovr registry configured.</p><pre tabindex="0"><code>'+esc(command)+'</code></pre></details></article>'+FACollection.showCode(entry.sourceFiles,"Source code")+'</section>';
  }
  function bindPublisher(row){
    const panel=document.querySelector(".publisher-preview");
    const button=panel.querySelector("button"),status=panel.querySelector('[role="status"]'),stage=panel.querySelector("#publisher-stage");
    function close(){
      stage.replaceChildren();
      button.setAttribute("aria-expanded","false");
      button.textContent="Load live demo";
      status.textContent="";
    }
    button.onclick=()=>{
      if(stage.firstChild){close();return;}
      if(!navigator.onLine){status.textContent="Connect to the internet to open the publisher’s demo.";return;}
      const frame=document.createElement("iframe");
      frame.title=row.title+" — publisher demo";
      frame.referrerPolicy="no-referrer";
      frame.setAttribute("sandbox","allow-scripts allow-same-origin");
      frame.onload=()=>{if(frame.isConnected)status.textContent="";};
      frame.onerror=()=>{if(frame.isConnected){close();status.textContent="The live demo is unavailable."; } };
      button.setAttribute("aria-expanded","true");
      button.textContent="Close live demo";
      status.textContent="Loading live demo…";
      frame.src=row.publicPreview.url;
      stage.append(frame);
    };
  }
  function bind(row, copy){
    const codeLink=document.querySelector("[data-study-code]");
    if(codeLink)codeLink.onclick=()=>document.querySelector(".source-code pre")?.focus();
    if(row.archiveStudy) FABlockStudies.bind(row.archiveStudy, copy);
    if(row.publicPreview)bindPublisher(row);
    if(row.motionGallery){
      const section=document.querySelector(".motion-gallery"),details=section.querySelector(".gallery-clip");
      const live=section.querySelector("[data-motion-live]");
      if(live)live.onclick=()=>{
        const slot=section.querySelector(".motion-live-stage");
        if(slot.firstChild){slot.replaceChildren();live.textContent="Load original demo";live.setAttribute("aria-expanded","false");return;}
        if(!navigator.onLine){section.querySelector(".motion-live-status").textContent="Connect to the internet to run the original demo.";return;}
        const frame=document.createElement("iframe");frame.title=row.title+" · Motion";
        frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-forms");frame.referrerPolicy="no-referrer";frame.src=row.motionGallery.live;
        slot.append(frame);live.textContent="Close original demo";live.setAttribute("aria-expanded","true");
        section.querySelector(".motion-live-status").textContent="";
      };
      const status=section.querySelector("output"),video=section.querySelector("video");
      details.ontoggle=()=>{
        if(!details.open){video.pause();return;}
        if(!navigator.onLine){
          video.hidden=true;
          status.textContent="Connect to the internet to play the gallery clip.";
          return;
        }
        video.hidden=false;
        status.textContent="";
        if(!video.getAttribute("src") || video.error)video.src=row.motionGallery.clip;
        video.play().catch(()=>{ /* The native play control is available when autoplay is disabled. */ });
      };
      video.onerror=()=>{video.hidden=true;status.textContent="The clip could not be loaded. Open the example on Motion to view it.";};
    }
    const host=document.querySelector(".registry-reader");if(!host)return;
    function change(category,id,focus){
      const [path,values]=location.hash.split("?"),query=new URLSearchParams(values);
      query.set("category",category);if(id)query.set("entry",id);else query.delete("entry");
      history.replaceState(null,"",path+"?"+query);host.outerHTML=registryView(row.registryCatalog.items);bind(row, copy);document.getElementById(focus)?.focus({preventScroll:true});
    }
    host.querySelector("#registry-category").onchange=e=>change(e.target.value,null,"registry-category");
    const select=host.querySelector("#registry-entry");
    select.onchange=e=>change(host.querySelector("#registry-category").value,e.target.value,"registry-entry");
    const entry=row.registryCatalog.items.find(item=>item.id===select.value);
    FACollection.setupCode("7ovr",entry.sourceFiles);
  }
  function registryGuide(row,fields){
    const url=fields["Install URL format"],name=fields["Registry name"]||row.title;
    const html='<section class="registry-intro"><h2>Using this registry</h2><p>Open '+link(row.url,name+'’s catalog')+' to choose an item. Its name identifies the files the shadcn CLI can add to your project.</p>'+(url?'<dl class="reading-facts"><div><dt>Item URL format</dt><dd><code>'+esc(url)+'</code></dd></div></dl>':"")+'</section>';
    return {visual:html,description:row.description,used:["Registry name","Install URL format"]};
  }
  function communityDirectory(row) {
    const {examples,topics,collections,libraries}=row.directory;
    const cards=examples.map(({asset,listing})=>{
      const record=FACollection.index.get(asset), poster=record.refs.find(ref=>ref.p==="magic-ui")?.preview?.poster;
      const image=poster?.light?'<img alt="" loading="lazy" src="library/component-previews/'+esc(poster.light)+'">':"";
      return '<article><a class="community-sample" href="#/asset/'+esc(asset)+'">'+image+'<strong>'+esc(record.title)+'</strong>'+icon("right")+'</a>'+link(listing,"Listing on 21st.dev")+'</article>';
    }).join("");
    const subjects=topics.map(([label,slug,asset,provider])=>'<tr><td><a href="#/asset/'+esc(asset)+'?from='+esc(provider)+'">'+esc(label)+'</a></td>'+
      '<td><a aria-label="'+esc(label)+' on 21st.dev" href="'+esc(row.url+"/s/"+slug)+'" target="_blank" rel="noopener noreferrer">Browse</a></td></tr>').join("");
    const creators=libraries.map(([name,id,url])=>'<li><a href="#/browse?from='+esc(id)+'">'+esc(name)+icon("right")+'</a>'+link(url,"Library on 21st.dev")+'</li>').join("");
    return {description:row.description,used:[],visual:
      '<section class="community-guide"><h2>Try in the archive</h2><p>These examples use Magic UI’s MIT-licensed source.</p><div class="community-examples">'+cards+'</div></section>'+
      '<section class="community-guide"><h2>Libraries in this archive</h2><ul class="community-libraries">'+creators+'</ul></section>'+
      '<section class="community-guide"><details><summary>Browse by subject</summary><table class="community-subjects" aria-label="Examples by subject"><thead><tr><th>Archive example</th><th>On 21st.dev</th></tr></thead><tbody>'+subjects+'</tbody></table></details></section>'+
      '<section class="community-guide"><h2>Browse on 21st.dev</h2><p>The full catalog requires a 21st account.</p><nav class="community-links" aria-label="More on 21st.dev">'+collections.map(([label,url])=>link(url,label)).join("")+'</nav></section>'};
  }
  function motionGallery(row){
    const {platform,access,apis=[],integrations=[]}=row.motionGallery;
    const context=[row.group,platform,...integrations,access].map(esc).join(" · ");
    const links=link(row.url,"Open example on Motion")+(access==="Free"?link(row.url+"#source","View gallery source"):"");
    return '<section class="motion-gallery" aria-label="Official gallery example"><p>'+context+'</p>'+
      (apis.length?'<ul class="motion-apis" aria-label="Find more examples by API">'+apis.map(api=>'<li><a href="#/browse?from=motion&amp;q='+encodeURIComponent(api)+'"><code>'+esc(api)+'</code></a></li>').join("")+'</ul>':"")+
      '<nav class="community-links" aria-label="Original gallery">'+links+'</nav>'+
      (row.motionGallery.live?'<button type="button" class="motion-live-button" data-motion-live aria-expanded="false">Load original demo</button><span role="status" class="motion-live-status"></span><div class="motion-live-stage"></div>':'')+
      '<details class="gallery-clip"><summary>Play gallery clip <small>Online</small></summary><video controls playsinline muted preload="none" aria-label="'+esc(row.title)+' gallery clip"></video><output role="status"></output></details></section>';
  }
  function guideline(provider,row){
    const f=row.fields||{},original=row.guidance;
    if(provider==="jakub"&&original){
      const skill=row.group==="Skills";
      return {description:original.purpose,visual:'<section class="guide-reading"><h2>In practice</h2><p>'+esc(original.practice)+'</p><p class="reading-note">'+(skill?'Use this guidance directly. Install the skill only to invoke it from a compatible agent.':original.historical?'Archived from Outtrue v0.3.0. This rule was removed in v0.3.1.':'Use this rule during review or enable it in the Outtrue plugin for Oxlint.')+'</p></section>',used:["Where to find it","Listed in","Listed under","Display location","Where it appears"]};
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
    if(row.studyFile)return {description:row.publicPreview?.description || row.description || "",visual:'<figure class="gallery-study"><figcaption>'+esc(row.studyMedium || "HTML")+' study by Form Archive<button type="button" data-study-code>View code ↓</button></figcaption>'+studyFrame(row)+'</figure>',used:[]};
    if(row.directory && provider==="21st-dev")return communityDirectory(row);
    if(row.archiveStudy)return {description:row.description,visual:FABlockStudies.figure(row),used:["Source category","Scope of use"]};
    if(provider==="uupm"&&row.kind==="layout"&&row.fields?.["Section Order"]){
      const f=row.fields,notes=[["Primary action","Primary CTA Placement"],["Color","Color Strategy"],["Interaction","Recommended Effects"],["Conversion","Conversion Optimization"]];
      return {description:row.description===f["Section Order"]?"":row.description,visual:landing(row,false)+'<section class="pattern-notes"><h2>Design notes</h2>'+detailRows(notes.map(([n,k])=>[n,f[k]]))+'</section>',used:["Pattern Name","Section Order",...notes.map(v=>v[1])]};
    }
    if(provider==="magic-ui"&&row.publicPreview){
      const poster=row.publicPreview.poster;
      const visual=poster?'<figure class="publisher-poster"><img src="library/'+esc(poster)+'" alt="'+esc(row.title+' — Magic UI preview')+'"></figure>':"";
      return {description:row.publicPreview.description||"",visual,used:[]};
    }
    if(provider==="shadcn"&&row.group==="Registry Directory"){
      return row.registryCatalog?.items.length?{description:"A free collection of Base UI blocks and complete pages for shadcn/ui projects.",visual:registryView(row.registryCatalog.items),used:["Registry name","Install URL format"]}:registryGuide(row,row.fields);
    }
    if(row.kind==="guide"||row.kind==="stack")return guideline(provider,row);
  }
  function thumbnail(provider,row){
    if(row.studyFile)return studyFrame(row,true);
    if(row.publicPreview?.poster)return '<img class="reading-thumb" loading="lazy" alt="" src="library/'+esc(row.publicPreview.poster)+'">';
    if(row.archiveStudy)return FABlockStudies.thumbnail(row);
    if(provider==="uupm"&&row.kind==="layout"&&row.fields?.["Section Order"])return landing(row,true);
    const cover=row.registryCatalog?.items.find(item=>item.poster);
    if(cover)return '<img class="reading-thumb" alt="" src="library/'+esc(cover.poster)+'">';
  }
  return {asset,thumbnail,bind,motionGallery,publisherPreview,studyFrame};
})();
