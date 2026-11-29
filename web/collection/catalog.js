"use strict";
const FAStore=new Map(), FARequests=new Map();
window.FAData=(key,data)=>FAStore.set(key,data);
const FACollection=(()=>{
  const {list:catalog,providers,stories}=window.FAIndex;
  const index=new Map(catalog.map(r=>[r.id,r]));
  const kinds={component:"Components",loader:"Loaders",palette:"Color scales",style:"Styles",font:"Typefaces",pairing:"Font pairings",icon:"Icons",product:"Product design",block:"Blocks",template:"Templates",hook:"Hooks",layout:"Landing patterns",chart:"Charts",motion:"Motion",guide:"Guidelines",stack:"Technology stacks",reference:"References"};
  const translations={button:"버튼",accordion:"아코디언",drawer:"드로어 서랍",dialog:"다이얼로그 대화상자 모달",tabs:"탭",breadcrumb:"브레드크럼 경로",select:"셀렉트 선택",checkbox:"체크박스",calendar:"달력",toast:"토스트 알림",tooltip:"툴팁",alert:"경고 알림",menu:"메뉴",input:"입력",slider:"슬라이더",table:"표 테이블",chart:"차트",badge:"배지",pagination:"페이지네이션",progress:"진행률",card:"카드",switch:"스위치",avatar:"아바타",skeleton:"스켈레톤"};
  const counts=Object.fromEntries(Object.keys(kinds).map(k=>[k,catalog.filter(r=>r.kind===k).length]));
  const keyText=r=>[r.id,r.title,r.terms,kinds[r.kind],...r.providers.map(p=>providers[p].title),...r.id.split("-").map(w=>translations[w]||"")].join(" ").normalize("NFKC").toLowerCase();
  const search=new Map(catalog.map(r=>{
    const topic=r.topic ? window.FAIndex.topics.labels[r.topic] : null;
    const terms=topic?[topic.title,r.subtopic,r.summary].filter(Boolean).join(" "):"";
    return [r.id,keyText(r)+" "+terms.toLowerCase()];
  }));
  const pageSize=24,fmt=n=>n.toLocaleString("en-US");
  const categories=[["component","Components"],["loader","Loaders"],["palettes","Color palettes"],["style","Styles"],["font","Typefaces"],["icon","Icons"],["block","Blocks and templates"],["hook","Hooks"],["guide","Guides and stacks"]];
  const familyKeys={block:["block","template"],guide:["guide","stack"],font:["font","pairing"]};
  const external=(url,label)=>/^https?:\/\//.test(url||"")?'<a class="external" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>':"";
  const assetHref=id=>"#/asset/"+encodeURIComponent(id);
  function originParams(params){
    if(current.view==="browse" && FATopics.isIndex(current.id)){
      const args=new URLSearchParams(current.params);params.set("back",current.id+(args.size?"?"+args:""));
    }
    return params;
  }
  const itemHref=(r,p=current.params.get("from"))=>{const args=originParams(new URLSearchParams());if(p)args.set("from",p);return assetHref(r.id)+(args.size?"?"+args:"");};
  const browse=(kind,query={})=>"#/browse"+(kind?"/"+encodeURIComponent(kind):"")+(Object.keys(query).length?"?"+new URLSearchParams(query):"");
  const number=k=>k==="palettes"?allPalettes.length:(familyKeys[k]||[k]).reduce((n,k)=>n+(counts[k]||0),0);
  function load(key,src){
    if(FAStore.has(key))return Promise.resolve(FAStore.get(key));
    if(!FARequests.has(key))FARequests.set(key,new Promise((yes,no)=>{
      const script=document.createElement("script");script.src="library/"+src+".js";
      script.onload=()=>{script.remove();if(FAStore.has(key))yes(FAStore.get(key));else no(Error("Could not load the data file."));};
      script.onerror=()=>{script.remove();FARequests.delete(key);no(Error("Could not load the data file."));};document.head.append(script);
    }));return FARequests.get(key);
  }
  async function record(ref){const k=ref.p+"-"+ref.b;const rows=await load(k,"data/"+k);return rows.find(r=>r.id===ref.id);}
  async function source(id,file){const idx=await load("src-"+id,"src/"+id);const n=idx[file];if(n===undefined)throw Error("Source file not found.");return (await load("src-"+id+"-"+n,"src/"+id+"-"+n))[file];}
  const nav=(key,text,href,n,mark)=>'<a data-nav="'+esc(key)+'" href="'+esc(href)+'">'+(mark?icon(mark):"")+'<span>'+esc(text)+'</span>'+(n==null?"":'<small'+(key==="saved"?' id="saved-count"':"")+'>'+fmt(n)+'</small>')+'</a>';
  function navigation(section,caption){
    const mainLinks=nav("home","Home","#/",null,"home")+nav("browse","All items",browse(),catalog.length+specimens.length,"all")+nav("saved","Saved","#/saved",saved.size,"saved");
    const cats=categories.map(([k,l])=>nav(k,l,k==="palettes"?"#/palettes":browse(k),number(k))).join("");
    const others=["product","layout","chart","motion","reference"];
    const moreNav='<details class="nav-group providers-nav"'+(others.includes(section)?" open":"")+'><summary>More categories</summary>'+others.map(k=>nav(k,kinds[k],browse(k),counts[k])).join("")+'</details>';
    const providersList=["shadcn","astryx","loading","oklch","uupm",...Object.keys(providers).filter(p=>!["shadcn","astryx","loading","oklch","uupm"].includes(p))].map(p=>nav("p-"+p,providers[p].title,browse("",{from:p}),providers[p].count)).join("");
    const studioNav=(current.view==="studio"||(!current.view&&current.params.get("family")))?'<div class="nav-group"><h2>Studio categories</h2>'+families.map(f=>navLink(f.id,f.name,linkTo("studio",f.id,"",current.params.get("view")),countOf(f.id),true)).join("")+'</div>':"";
    directory.innerHTML='<div class="nav-group">'+mainLinks+'</div><div class="nav-group"><h2>Browse by category</h2>'+cats+'</div>'+moreNav+'<details class="nav-group providers-nav"'+(section.startsWith("p-")?" open":"")+'><summary>Browse by source</summary>'+providersList+'</details><div class="nav-group">'+nav("studio","Studio","#/studio",specimens.length)+nav("stories","Astryx Storybook","#/stories",stories)+nav("sources","Source notes","#/sources")+nav("links","Source coverage","#/links")+'</div>'+studioNav;
    directory.querySelector('[data-nav="'+CSS.escape(section)+'"]')?.setAttribute("aria-current","page");
    if(studioNav&&current.params.get("family")){directory.querySelector('[aria-current]')?.removeAttribute("aria-current");directory.querySelector('[data-family="'+CSS.escape(current.params.get("family"))+'"]')?.setAttribute("aria-current","page");}
    document.querySelector("#crumb").innerHTML='<a href="#/">Collection</a>'+icon("right")+'<span>'+esc(caption)+'</span>';
    field.placeholder="Search collection"; field.setAttribute("aria-label",field.placeholder);
    field.value=current.params.get("q")||"";
  }
  function loadingTile(r){return r.markup.replace(/id="([^"]+)"/g,(_m,id)=>'id="'+r.id+"-"+id+'"').replace(/url\(#([^)]+)\)/g,(_m,id)=>"url(#"+r.id+"-"+id+")");}
  const themeProviders=new Set(["shadcn","astryx","radix-themes","loading"]);
  function previewUrl(p,example,rec,options={}){
    const q=new URLSearchParams({p,x:example.export||example.exportName||"default",...options});
    if(example.skin)q.set("skin",example.skin);
    if((themeProviders.has(p)||example.skin==="slider") && document.documentElement.dataset.theme==="dark")q.set("dark","1");
    if(example.css)q.set("sheet","1");
    if(example.preset)q.set("preset",example.preset);
    if(example.module)q.set("m",example.module);if(example.style)q.set("style",example.style);if(example.direction)q.set("dir",example.direction);
    if(p==="loading"){q.set("x",rec.component);q.set("props",JSON.stringify({size:48}));}
    return "library/preview.html#"+q;
  }
  function iframe(url,title,mini=false){const args=new URLSearchParams(url.split("#")[1]);return '<iframe '+((themeProviders.has(args.get('p'))||args.get('skin')==='slider')?'data-appearance ':'')+(mini?'tabindex="-1" aria-hidden="true" loading="lazy"':'title="'+esc(title)+'"')+' sandbox="allow-scripts allow-same-origin" src="'+esc(url)+'"></iframe>';}
  function bands(colors){return '<div class="colour-sequence">'+colors.map(c=>'<i style="background:'+esc(c)+'"></i>').join("")+'</div>';}
  function fontFace(key,data,sample){
    if(!data)return "";
    const family="fa-"+key.replace(/[^a-z0-9-]/gi,"");
    if(!document.getElementById("face-"+family)){const style=document.createElement("style");style.id="face-"+family;style.textContent='@font-face{font-family:"'+family+'";src:url("'+data+'");font-display:swap}';document.head.append(style);}
    return '<span lang="und" style="font-family:'+family+'">'+esc(sample)+'</span>';
  }
  function glyph(r,weight){return "library/glyphs/"+weight+"/"+r.glyph+(weight==="regular"?"":"-"+weight)+".svg";}
  function typedPreview(p,r,mini){
    if(mini){const thumb=FAReadings.thumbnail(p,r);if(thumb)return thumb;}
    if(r.specimen && byId.has(r.specimen))return '<iframe title="'+esc(r.title)+'" '+(mini?'tabindex="-1" aria-hidden="true" loading="lazy" ':"")+'sandbox="allow-scripts" src="examples/'+esc(r.specimen)+'.html"></iframe>';
    if(r.kind==="loader")return '<div class="spinner-art">'+loadingTile(r)+'</div>';
    if(r.kind==="palette")return bands(r.light);
    if(r.colors?.length)return bands(r.colors.map(chip=>chip.value));
    if(r.vector)return '<img class="large-glyph" alt="" src="library/radix-icons/'+esc(r.id)+'.svg">';
    if(r.glyph)return '<img class="large-glyph" alt="" src="'+glyph(r,"regular")+'">';
    if(r.sample)return '<div class="font-sample">'+fontFace(r.id,r.sample.data,r.sample.sample)+'</div>';
    if(r.kind==="pairing"&&r.samples)return '<div class="pair-sample">'+r.samples.map((f,i)=>f?fontFace(r.id+i,f.data,f.sample):"").join("")+'</div>';
    if(r.palette){const set=roleLibrary.sets.find(s=>s.id===r.palette);if(set)return bands(set.values.slice(0,8));}
    const example=r.implementations?.flatMap(i=>i.examples||[]).find(v=>v.module);
    if(example)return iframe(previewUrl(p,example,r,mini?{compact:"1"}:{}),r.title,mini);
    if(p==="uupm" && FAStudies[r.kind])return FAStudies[r.kind](r);
    if(r.kind==="layout"&&r.fields?.["Section Order"]){
      const sections=r.fields["Section Order"].split(/\s*(?:→|->|>|\|)\s*/).filter(Boolean);
      if (mini) return '<div class="flow-sample">'+sections.map(s=>'<span>'+esc(s)+'</span>').join("")+'</div>';
      return '<section class="layout-outline"><h2>Page structure</h2><p>The source provides a section outline and design guidance. No runnable page is included.</p><ol>'+sections.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ol></section>';
    }
    if(r.kind==="hook")return '<code class="hook-sample">'+esc(r.alias||r.title)+'()</code>';
    return '<div class="text-sample"><b>'+esc(r.group||kinds[r.kind])+'</b><span>'+esc(r.description||r.title)+'</span></div>';
  }
  function filters(){
    const params=current.params, selected=params.get("from")||"",selectedKind=params.get("kind")||"";
    const allowed=current.id?(familyKeys[current.id]||[current.id]):Object.keys(kinds);
    const scoped=catalog.filter(r=>allowed.includes(r.kind)&&(!selected||r.providers.includes(selected)));
    const kindsHere=allowed.filter(k=>scoped.some(r=>r.kind===k));
    const filter=(id,label,options,value)=>'<label>'+label+'<select id="'+id+'"><option value="">All</option>'+options.map(([k,l])=>'<option value="'+esc(k)+'"'+(k===value?' selected':'')+'>'+esc(l)+'</option>').join("")+'</select></label>';
    const choices=Object.entries(providers).filter(([p])=>catalog.some(r=>allowed.includes(r.kind)&&r.providers.includes(p))).map(([p,v])=>[p,v.title]);
    const groupLabels=new Map(scoped.filter(r=>!selectedKind||r.kind===selectedKind).flatMap(r=>r.refs.filter(f=>f.p===selected && f.group).map(f=>[f.group,f.groupLabel||f.group])));
    const groups=[...groupLabels].sort((a,b)=>a[1].localeCompare(b[1],"en"));
    const topical=FATopics.isIndex(current.id);
    const indexShown=topical && !["topic","page","q","from","kind","group","display"].some(k=>params.get(k));
    const display=indexShown?"topics":params.get("display")==="names"?"names":"preview";
    const layout='<div class="catalog-layout">'+(topical?'<button data-catalog-layout="topics" aria-pressed="'+indexShown+'">Topics</button>':"")+'<button data-catalog-layout="preview" aria-pressed="'+(display==="preview")+'">Preview</button><button data-catalog-layout="names" aria-pressed="'+(display==="names")+'">List</button></div>';
    return '<div class="catalog-filters">'+filter("catalog-provider","Source",choices,selected)+(kindsHere.length>1?filter("catalog-kind","Type",kindsHere.map(k=>[k,kinds[k]]),selectedKind):"")+(groups.length>1?filter("catalog-group","Group",groups.map(([,label])=>[label,label]),groupLabels.get(params.get("group"))||params.get("group")):"")+layout+'</div>';
  }
  function setParam(key,value){const params=new URLSearchParams(current.params);if(value)params.set(key,value);else params.delete(key);if(key==="from"||key==="kind")params.delete("group");if(key==="from")params.delete("kind");params.delete("page");navigate("#/"+current.view+(current.id?"/"+current.id:"")+(params.size?"?"+params:""));}
  function paginate(total,page,limit=pageSize,compact=false){
    const max=Math.ceil(total/limit);if(max<2)return "";
    const url=n=>{const p=new URLSearchParams(current.params);p.set("page",n);return "#/"+current.view+(current.id?"/"+current.id:"")+"?"+p;};
    if(compact){
      const arrow=(n,label,iconName)=>'<a href="'+esc(url(n))+'" aria-label="'+label+'" title="'+label+'">'+icon(iconName)+'</a>';
      return '<nav class="page-shortcuts" aria-label="Result pages">'+(page>1?arrow(page-1,"Previous page","left"):"")+'<span>Page '+fmt(page)+' of '+fmt(max)+'</span>'+(page<max?arrow(page+1,"Next page","right"):"")+'</nav>';
    }
    return '<nav class="pager" aria-label="Pagination">'+(page>1?'<a href="'+esc(url(page-1))+'">← Previous</a>':'<span></span>')+'<span>'+fmt(page)+' / '+fmt(max)+'</span>'+(page<max?'<a href="'+esc(url(page+1))+'">Next →</a>':'<span></span>')+'</nav>';
  }
  function cardInfo(r){const refs=r.refs.filter(f=>!current.params.get("from")||f.p===current.params.get("from"));const access=refs.every(f=>f.local==="Source link")?" · Source link":"";const names=refs.map(f=>providers[f.p].title);const compact=names.length>2?names.slice(0,2).join(" · ")+" +"+(names.length-2):names.join(" · ");return '<div class="asset-card-info"><a href="'+itemHref(r)+'"><strong>'+esc(r.title)+'</strong><small>'+esc(compact)+access+(r.count?' · '+fmt(r.count)+(r.count===1?' example':' examples'):"")+'</small></a>'+saveButton({id:r.id,name:r.title})+'</div>';}
  function tile(r){return '<article class="asset-card"><a tabindex="-1" aria-hidden="true" class="asset-stage" data-thumb="'+r.id+'" href="'+itemHref(r)+'"></a>'+cardInfo(r)+'</article>';}
  function fillTiles(){
    document.querySelectorAll("[data-thumb]").forEach(async el=>{
      const r=index.get(el.dataset.thumb);if(!r)return;
      try{const ref=r.refs.find(v=>v.p===current.params.get("from"))||r.refs.find(v=>v.p==="shadcn")||r.refs[0];const row=await record(ref);if(el.isConnected)el.innerHTML=typedPreview(ref.p,row,true);}
      catch(e){if(el.isConnected)el.textContent=e.message;}
    });
  }
  function componentRef(group){
    const scoped=current.params.get("from"),refs=group.refs;
    if(scoped)return refs.find(ref=>ref.p===scoped) || refs[0];
    return refs.find(ref=>ref.p==="shadcn" && ref.preview) || refs.find(ref=>ref.preview) || refs[0];
  }
  function componentTile(group){
    const ref=componentRef(group),demo=ref.preview,params=originParams(new URLSearchParams());
    if(current.params.get("from"))params.set("from",ref.p);
    if(demo){params.set("impl",ref.p+"/"+demo.impl);params.set("example",demo.id);}
    const href=assetHref(group.id)+(params.size?"?"+params:"");
    const summary=ref.description.replace(/^A high-quality, unstyled React /,"A React ").replace(/`([^`]+)`/g,"$1");
    const description=summary?'<small>'+esc(summary)+'</small>':"";
    const title='<a href="'+esc(href)+'"><strong>'+esc(group.title)+'</strong>'+description+'</a>';
    const info='<div class="asset-card-info">'+title+saveButton({id:group.id,name:group.title})+'</div>';
    if(!demo){
      return '<article class="component-reference">'+info+'<span>'+esc(ref.local==="Source link"?"Source reference":"Code reference")+'</span></article>';
    }
    function image(className,light,dark){
      if(!light)return "";
      const dir="library/component-previews/";
      return '<img class="'+className+'" loading="lazy" alt="" data-light="'+esc(dir+light)+'"'+(dark?' data-dark="'+esc(dir+dark)+'"':"")+'>';
    }
    const files=demo.poster || {};
    const still=image("specimen-still",files.light,files.dark) || '<span class="uncaptured-preview">Open '+esc(group.title)+' preview</span>';
    return '<article class="asset-card component-card"><a class="asset-stage component-stage" tabindex="-1" aria-hidden="true" href="'+esc(href)+'" data-demo="'+esc(previewUrl(ref.p,demo,{}, {compact:"1"}))+'" data-themeable="'+(themeProviders.has(ref.p)||demo.skin==="slider")+'">'+still+image("specimen-next",files.lightActive,files.darkActive)+'</a>'+info+'</article>';
  }

  function libraryRows(){
    const p=current.params,from=p.get("from"),kind=p.get("kind"),q=words(p.get("q")||""),isSaved=current.view==="saved";
    const studioOnly=from==="studio";
    let rows=catalog.filter(r=>(!isSaved||saved.has(r.id))&&(!current.id||(familyKeys[current.id]||[current.id]).includes(r.kind))&&(!kind||r.kind===kind)&&(!from||r.providers.includes(from))&&(!p.get("group")||r.refs.some(ref=>(!from||ref.p===from)&&(ref.group===p.get("group")||ref.groupLabel===p.get("group"))))&&q.every(t=>search.get(r.id).includes(t)));
    const authored=((!from||studioOnly)&&!current.id&&!kind?specimens:[]).filter(r=>(!isSaved||saved.has(r.id))&&q.every(t=>searchIndex.get(r.id).includes(t))).map(s=>({studio:s,id:s.id}));
    if(q.length||isSaved)rows=[...authored,...rows];else rows.push(...authored);
    const grouped=current.view==="browse" && FATopics.isIndex(current.id);
    const topic=grouped?FATopics.model(current.id,rows):null;
    const host=document.querySelector("#catalog-results");if(!host)return;
    if(grouped){
      const display=topic.overview?"topics":p.get("display")==="names"?"names":"preview";
      document.querySelectorAll("[data-catalog-layout]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.catalogLayout===display)));
    }
    if(topic?.overview){
      host.innerHTML=FATopics.directory(current.id,topic,componentTile);
      FAComponentGallery.observe();return;
    }
    if(topic)rows=topic.rows;
    const namesOnly=p.get("display")==="names",isLoader=(current.id==="loader"||from==="loading"||kind==="loader");
    const components=!namesOnly && (current.id==="component" || kind==="component");
    if(components)rows.sort((a,b)=>Number(Boolean(componentRef(b).preview))-Number(Boolean(componentRef(a).preview)));
    const limit=isLoader?100:namesOnly?200:grouped && current.id==="icon"?72:grouped && current.id==="guide"?32:pageSize;
    const page=Math.min(Math.max(1,Math.floor(Number(p.get("page"))||1)),Math.max(1,Math.ceil(rows.length/limit)));
    const chunk=rows.slice((page-1)*limit,page*limit);
    const count='<div class="collection-count" tabindex="-1" role="status">'+fmt(rows.length)+(rows.length===1?' item':' items')+(rows.length?' <span>· '+fmt((page-1)*limit+1)+'–'+fmt((page-1)*limit+chunk.length)+'</span>':"")+'</div>';
    const layout=namesOnly?"name-directory":isLoader?"asset-grid loader-grid":"asset-grid";
    let content;
    if(grouped && !namesOnly && ["icon","guide"].includes(current.id)){
      const isIcon=current.id==="icon";
      content='<div class="'+(isIcon?"glyph-directory":"guide-directory")+'">'+chunk.map(r=>(isIcon?FATopics.iconTile:FATopics.guideRow)(r,itemHref(r),saveButton({id:r.id,name:r.title}))).join("")+'</div>';
    }else if(components){
      const live=chunk.filter(r=>componentRef(r).preview),references=chunk.filter(r=>!componentRef(r).preview);
      content=(live.length?'<div class="asset-grid component-grid">'+live.map(componentTile).join("")+'</div>':"")+
        (references.length?'<section class="component-references"><h2>Source references</h2>'+references.map(componentTile).join("")+'</section>':"");
    }else{
      content='<div class="'+layout+'">'+chunk.map(r=>namesOnly?(r.studio?'<div class="asset-card-info"><a href="#/s/'+r.id+'">'+esc(r.studio.name)+'</a>'+saveButton(r.studio)+'</div>':cardInfo(r)):r.studio?card(r.studio):tile(r)).join("")+'</div>';
    }
    const motion=components && chunk.some(r=>componentRef(r).preview)?'<button id="gallery-motion" type="button" aria-label="Animate component previews"></button>':"";
    host.innerHTML=(topic?FATopics.path(current.id,topic):"")+'<div class="results-heading">'+count+'<div class="result-actions">'+motion+paginate(rows.length,page,limit,true)+'</div></div>'+content+(!rows.length?'<p class="empty">'+(isSaved&&!saved.size?"Save an element with its bookmark to find it here.":"No matching items.")+'</p>':"")+paginate(rows.length,page,limit);
    fillTiles();
    FAComponentGallery.observe();
  }
  function directoryView(){
    const title=current.view==="saved"?"Saved":providers[current.params.get("from")]?.title||categories.find(c=>c[0]===current.id)?.[1]||kinds[current.id]||"All items";
    navigation(current.view==="saved"?"saved":current.id||(current.params.get("from")?"p-"+current.params.get("from"):"browse"),title);
    const topical=FATopics.isIndex(current.id);
    const active=providers[current.params.get("from")];const info=active?'<p>'+external(active.url,"Official collection")+'</p>':topical?'<p class="collection-intro">'+esc(FATopics.intro(current.id))+'</p>':"";
    main.innerHTML='<header class="catalog-heading"><h1>'+esc(title)+'</h1>'+info+'</header>'+filters()+'<section id="catalog-results"></section>';
    document.querySelectorAll("[data-catalog-layout]").forEach(b=>b.onclick=()=>{
      const style=b.dataset.catalogLayout;
      if(topical && style==="topics"){navigate(browse(current.id));return;}
      if(topical && !current.params.get("topic"))current.params.set("topic","all");
      if(topical && current.id==="guide" && current.params.has("topic") && !current.params.has("sub"))current.params.set("sub","all");
      setParam("display",style==="names"?"names":"");
    });
    document.getElementById("catalog-provider").onchange=e=>setParam("from",e.target.value);
    document.getElementById("catalog-kind")?.addEventListener("change",e=>setParam("kind",e.target.value));document.getElementById("catalog-group")?.addEventListener("change",e=>setParam("group",e.target.value));libraryRows();
  }
  async function home(){
    navigation("home","Home");
    const display=[["component","Components","Button · Accordion · Dialog",browse("component")],["loader","Loaders","loading.dev",browse("loader")],["palettes","Color palettes","Scales and role palettes","#/palettes"]];
    const picks=["component-switch","component-calendar","component-accordion","component-slider","component-avatar","component-tabs"].map(k=>index.get(k)).filter(Boolean);
    const priority=["shadcn","astryx","loading","oklch","uupm"];
    const ordered=[...priority,...Object.keys(providers).filter(p=>!priority.includes(p))];
    const doors=display.map(([id,label,description,url])=>'<a class="door" href="'+url+'"><div class="door-art art-'+id+'" id="door-'+id+'"></div><div class="door-caption"><div><h2>'+label+'</h2><span>'+description+'</span></div><b>'+fmt(number(id))+' '+icon("right")+'</b></div></a>').join("");
    const sources=ordered.map(id=>'<a href="'+browse("",{from:id})+'"><strong>'+esc(providers[id].title)+'</strong><span class="source-total">'+fmt(providers[id].count)+'</span>'+icon("right")+'</a>').join("");
    main.innerHTML='<header class="catalog-heading home-heading"><div><h1>Design element collection</h1><p>'+fmt(catalog.length+specimens.length)+' items · '+fmt(ordered.length)+' sources</p></div><a class="home-all" href="#/browse">All items '+icon("arrow")+'</a></header><div class="doors">'+doors+'</div><section class="home-work"><div class="major-heading"><h2>Component previews</h2><a href="#/browse/component">View all '+icon("arrow")+'</a></div><div class="asset-grid">'+picks.map(tile).join("")+'</div></section><section><div class="major-heading"><h2>Collections by source</h2><a href="#/links">Coverage '+icon("arrow")+'</a></div><div class="source-directory collection-sources">'+sources+'</div></section>';
    fillTiles();
    const coverProvider=matchMedia("(max-width:560px)").matches?"shadcn":"astryx";
    const btn=index.get("component-button"),row=await record(btn.refs.find(ref=>ref.p===coverProvider));const btnEl=document.getElementById("door-component");if(!btnEl)return;
    btnEl.innerHTML=iframe(previewUrl(coverProvider,row.implementations[0].examples[0],row,{compact:"1"}),"Button",true);
    const spin=await Promise.all(["arc","grid","wave","pulse","orbit","dots"].map(id=>index.get("loading-"+id)).filter(Boolean).map(r=>record(r.refs[0])));
    const extra=catalog.filter(r=>r.kind==="loader"&&!spin.some(x=>r.id==="loading-"+x.id)).slice(0,6-spin.length);
    spin.push(...await Promise.all(extra.map(r=>record(r.refs[0]))));const l=document.getElementById("door-loader");if(l)l.innerHTML=spin.map(r=>'<span>'+loadingTile(r)+'</span>').join("");
    const pal=await record((index.get("oklch-indigo")||catalog.find(r=>r.kind==="palette")).refs[0]);const el=document.getElementById("door-palettes");if(el)el.innerHTML=bands(pal.light);
  }

  function selectOptions(items,selected,text){return items.map((r,i)=>'<option value="'+i+'"'+(selected===i?" selected":"")+'>'+esc(text(r))+'</option>').join("");}
  function fieldsTable(obj){return '<dl class="fields">'+Object.entries(obj).filter(([,v])=>v!=null&&v!=="").map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(typeof v==="object"?JSON.stringify(v):v)+'</dd>').join("")+'</dl>';}
  function activeScale(r) {
    return r.variants?.find(v=>v.id===current.params.get("scale")) || r.variants?.[0] || r;
  }
  function palettePanel(r){
    const mode=current.params.get("mode")==="dark"?"dark":"light",scale=activeScale(r),values=scale[mode];
    const step=i=>r.steps?.[i]??String(i+1).padStart(2,"0");
    const modes=r.sharedModes?"":'<div class="mode-buttons"><button data-mode-choice="light" aria-pressed="'+(mode==="light")+'">Light</button><button data-mode-choice="dark" aria-pressed="'+(mode==="dark")+'">Dark</button></div>';
    const choose=r.variants?'<label class="scale-format">Format <select id="scale-format">'+r.variants.map(v=>'<option value="'+esc(v.id)+'"'+(v===scale?' selected':'')+'>'+esc(v.label)+'</option>').join("")+'</select></label>':"";
    return '<div class="panel-toolbar"><b>'+r.light.length+' steps</b>'+choose+modes+'</div><div class="palette-large '+mode+'">'+values.map((v,i)=>'<button style="--chip:'+esc(v)+'" data-color="'+esc(v)+'" title="'+esc(v)+'"><i></i><span>'+step(i)+'</span></button>').join("")+'</div><div class="value-list">'+values.map((v,i)=>'<button data-color="'+esc(v)+'"><i style="background:'+esc(v)+'"></i><span>'+step(i)+'</span><code>'+esc(v)+'</code></button>').join("")+'</div><div class="code-actions"><button id="copy-scale">'+(r.sharedModes?'Copy CSS':'Copy current CSS')+'</button><button id="download-scale">'+(r.sharedModes?'Download CSS':'Download both modes')+'</button></div>';
  }
  function download(file,value){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([value],{type:"text/plain;charset=utf-8"}));a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function writeClipboard(value){copyText(value).then(()=>announce("Copied.")).catch(err=>announce(err.message));}
  function scaleCSS(scale,mode,selector=":root",indent=""){
    const vars=scale.variables||scale[mode].map((_,i)=>"--color-"+(i+1));
    return [indent+selector+" {",...scale[mode].map((v,i)=>indent+"  "+vars[i]+": "+v+";"),indent+"}"].join("\n");
  }
  function downloadCSS(row){
    const scale=activeScale(row);
    return scaleCSS(scale,"light")+"\n"+(row.sharedModes?"":"\n@media (prefers-color-scheme: dark) {\n"+scaleCSS(scale,"dark",":root","  ")+"\n}\n");
  }
  function loaderControls(r){return '<div class="loader-controls">'+r.options.map(o=>'<label>'+esc(o.label)+'<select data-loader-prop="'+esc(o.prop)+'">'+o.values.map(v=>'<option value="'+esc(v.value)+'"'+(v.default?' selected':'')+'>'+esc(v.label)+'</option>').join("")+'</select></label>').join("")+'<label>Duration (ms)<input id="loader-duration" type="range" min="'+r.durationRange.min+'" max="'+r.durationRange.max+'" step="10" value="'+r.duration+'"><output>'+r.duration+'</output></label><label>Color<input id="loader-color" type="color" value="'+(document.documentElement.dataset.theme==="dark"?"#f4f4f4":"#242424")+'"></label><button id="loader-pause" aria-pressed="false">Pause</button></div><div class="code-actions"><button id="copy-loader">Copy JSX</button></div>';}
  function setupLoader(r){
    let pause=false,latest={size:48,duration:r.duration};
    const update=()=>{
      const props={};document.querySelectorAll("[data-loader-prop]").forEach(e=>{const value=e.value;props[e.dataset.loaderProp]=/^\d+(\.\d+)?$/.test(value)?Number(value):value==="true"?true:value==="false"?false:value;});
      props.playState=pause?"paused":"running";props.duration=Number(document.querySelector("#loader-duration").value);props.color=document.querySelector("#loader-color").value;
      latest=props;document.querySelector(".loader-controls output").value=props.duration;
      document.querySelector("#official-preview iframe")?.contentWindow?.postMessage({type:"form-archive:loader",props,paused:pause},"*");
    };
    document.querySelector("#copy-loader").onclick=()=>writeClipboard('import { '+r.component+' } from "loading-dev";\n\nexport default function Example(){return <'+r.component+' {...'+JSON.stringify(latest)+'} />;}'.replaceAll("\\n","\n"));
    const color=document.querySelector("#loader-color");
    color.addEventListener("input",()=>{color.dataset.custom="true";});
    document.querySelector(".loader-controls").addEventListener("input",update);
    document.querySelector("#official-preview iframe").addEventListener("load",update);
    update();
    document.querySelector("#loader-pause").onclick=e=>{pause=!pause;e.target.setAttribute("aria-pressed",pause);e.target.textContent=pause?"Play":"Pause";update();};
  }
  document.addEventListener("form-archive:appearance",event=>{
    const color=document.getElementById("loader-color");
    if(color && !color.dataset.custom){
      color.value=event.detail.dark?"#f4f4f4":"#242424";
      color.closest(".loader-controls").dispatchEvent(new Event("input"));
    }
    const link=document.querySelector("main a.open-preview[data-appearance]");
    if(link){const url=new URL(link.href),args=new URLSearchParams(url.hash.slice(1));args.set("dark",event.detail.dark?"1":"0");url.hash=args;link.href=url.href;}
  });
  function showCode(id,files,heading){
    if(!files.length)return "";
    return '<section class="source-code"><h2>'+esc(heading)+'</h2><div class="file-tools"><label>File<select id="source-file">'+files.map((f,i)=>'<option value="'+i+'">'+esc(f)+'</option>').join("")+'</select></label><button id="source-copy">Copy</button><button id="source-download">Download</button></div><pre tabindex="0"><code id="source-code"></code></pre></section>';
  }
  async function setupCode(p,files){
    if(!files.length)return;const select=document.getElementById("source-file"),box=document.getElementById("source-code");
    async function update(){
      const file=files[Number(select.value)];box.textContent="Loading…";
      try{const value=await source(p,file);if(!select.isConnected||files[Number(select.value)]!==file)return;box.textContent=value;document.getElementById("source-copy").onclick=()=>writeClipboard(value);document.getElementById("source-download").onclick=()=>download(file.split("/").pop(),value);}
      catch(e){if(box.isConnected)box.textContent=e.message;}
    }
    select.onchange=update;await update();
  }
  function assetSources(provider,row,imp,example,group) {
    const links=new Map();
    function add(url,label) {
      if (!url || !label || links.has(url)) return;
      if (!/^(?:https?:\/\/|#\/|library\/notices\/)/.test(url)) return;
      links.set(url,label);
    }
    add(imp?.url || row.url,row.linkLabel || "Documentation");
    add(example?.url,"Original example");
    for(const link of row.publicLinks || []) add(link.url,link.label);
    if(imp?.parent && index.has("component-"+imp.parent))add(assetHref("component-"+imp.parent)+"?from=astryx","Parent component · "+index.get("component-"+imp.parent).title);
    add(row.external,row.externalLabel || (row.kind==="font"?"Original typeface":"Official preview"));
    add(row.localHref,row.localLabel || "Open in the collection");
    const rights=row.rightsUrl || (provider==="magic-ui" && (row.access==="paid" || row.group?.startsWith("Pro · ")) ? providers[provider].license.proSource.url : "");
    if(rights)add(rights,"Usage terms");
    else if(providers[provider].hasNotice && !["link","paid"].includes(row.access))add("library/notices/"+provider+".txt","Source license");
    if(row.sample)add("library/notices/font-"+row.sample.license+".txt","Typeface license");
    const fields={};
    for(const [key,value] of Object.entries(row.fields || {})) {
      if(typeof value==="string" && /^https?:\/\/\S+$/.test(value) && !(/\{[^}]+\}/.test(value)))add(value,key);
      else fields[key]=value;
    }
    const items=[...links].map(([url,label])=>'<li><a href="'+esc(url)+'"'+(url.startsWith("#")?"":' target="_blank" rel="noopener noreferrer"')+'>'+esc(label)+'</a></li>');
    const rest=group.providers.filter(id=>id!==provider);
    const other=rest.length?'<p class="other-sources">Also available from '+rest.map(id=>'<a href="'+assetHref(group.id)+'?from='+encodeURIComponent(id)+'">'+esc(providers[id].title)+'</a>').join(", ")+'</p>':"";
    const html='<footer class="asset-citations"><h2>Sources</h2><p class="source-name">'+esc(providers[provider].title)+'</p>'+(items.length?'<ul>'+items.join("")+'</ul>':"")+(example?.adaptation?'<p class="asset-note">'+esc(example.adaptation)+'</p>':"")+other+'</footer>';
    return {html,fields};
  }
  function implementationLabel(v) {
    const name=providers[v.p].title;
    return !v.imp || v.imp.label===name || v.imp.label==="React" ? name : name+" · "+v.imp.label;
  }
  function exampleLabel(example,provider) {
    const title=(example.section==="showcase" && !/^showcase/i.test(example.label) ? "Showcase · " : "")+example.label;
    return example.module || provider==="loading" ? title : title+" (code)";
  }
  function variantField(label,id,options) {
    return '<label class="variant-field" for="'+id+'"><span>'+label+'</span><select id="'+id+'"><button type="button"><selectedcontent></selectedcontent></button>'+options+'</select></label>';
  }
  function exampleHref(id,variant,example) {
    const params=new URLSearchParams(current.params);
    params.set("impl",variant.p+(variant.imp?"/"+variant.imp.id:""));
    if(example)params.set("example",example.id);else params.delete("example");
    if(params.has("from"))params.set("from",variant.p);
    return assetHref(id)+"?"+params;
  }

  let returnControl;
  function changeExample(hash,control){
    returnControl={hash,control};
    navigate(hash);
  }
  async function asset(id){
    const group=index.get(id);if(!group){main.innerHTML='<h1>Item not found</h1>';return;}
    const token=location.hash;const rows=await Promise.all(group.refs.map(record));if(token!==location.hash)return;
    const refs=group.refs.map((ref,i)=>({ref,r:rows[i]}));const variants=refs.flatMap(({r,ref})=>(r.implementations?.length?r.implementations:[null]).map(imp=>({p:ref.p,r,imp})));
    const uid=v=>v.p+(v.imp?"/"+v.imp.id:"");
    const preferred=current.params.get("impl"), requested=current.params.get("example"), from=current.params.get("from");
    const candidates=from?variants.filter(v=>v.p===from):variants;
    const runnable=v=>v.imp?.examples?.some(ex=>ex.module || v.p==="loading");
    const byProvider=candidates.find(v=>v.p==="shadcn" && runnable(v)) || candidates.find(runnable) || candidates[0] || variants[0];
    const matchesExample=v=>v.imp?.examples?.some(ex=>ex.id===requested);
    const matched=!preferred && requested && !matchesExample(byProvider) && candidates.find(matchesExample);
    const variant=variants.find(v=>uid(v)===preferred) || matched || byProvider;
    const which=variants.indexOf(variant), {p,r,imp}=variant, examples=imp?.examples || [];
    const example=examples.find(v=>v.id===requested) || examples.find(v=>v.module || p==="loading") || examples[0];
    const choice=examples.indexOf(example);
    const invalid=(preferred && uid(variant)!==preferred) || (requested && example?.id!==requested);
    if(invalid || (from && from!==p))history.replaceState(null,"",exampleHref(id,variant,example));
    const fileList=[...new Set([example?.previewFile,example?.file,...(example?.files||[]),...(imp?.files||[]),imp?.docs].filter(Boolean))];
    navigation(current.params.get("from")?"p-"+p:group.kind,r.title);
    const implControl=variants.length>1?variantField("Implementation","official-impl",selectOptions(variants,which,implementationLabel)):"";
    const exampleControl=examples.length>1?variantField("Example","official-example",selectOptions(examples,choice,e=>exampleLabel(e,p))):example?'<p class="only-example"><span>Example</span>'+esc(exampleLabel(example,p))+'</p>':"";
    const embed=Boolean(example && (example.module || p==="loading"));
    const preview=embed?previewUrl(p,example,r):"";
    const fullPreview=embed?'<a class="open-preview" '+(themeProviders.has(p)||example.skin==="slider"?'data-appearance ':'')+'href="'+esc(preview)+'" target="_blank" rel="noopener">Open preview</a>':"";
    const toolbar=implControl+exampleControl+fullPreview;
    const reading=FAReadings.asset(p,r);
    let visual="";
    if(reading)visual=reading.visual;
    else if(r.kind==="palette")visual=palettePanel(r);
    else if(embed)visual='<div class="official-frame" id="official-preview">'+iframe(preview,r.title+' — '+example.label)+'</div>'+(p==="loading"?loaderControls(r):"");
    else if(r.specimen)visual='<div class="official-frame">'+typedPreview(p,r,false)+'</div>';
    else if(r.vector)visual='<div class="vector-preview"><img src="library/radix-icons/'+esc(r.id)+'.svg" alt="'+esc(r.title)+'"><a class="button-link" href="library/radix-icons/'+esc(r.id)+'.svg" download>Download SVG</a></div>';
    else if(r.glyph)visual='<div class="glyph-weights">'+r.weights.map(w=>'<figure><img src="'+glyph(r,w)+'" alt="'+esc(w)+'"><figcaption>'+esc(w)+' <a href="'+glyph(r,w)+'" download>SVG ↓</a></figcaption></figure>').join("")+'</div>';
    else if(!imp && (r.kind!=="component" || r.access!=="link"))visual='<div class="detail-art">'+typedPreview(p,r,false)+'</div>';
    const sources=assetSources(p,r,imp,example,group);
    if(reading)for(const key of reading.used)delete sources.fields[key];
    const back=current.params.get("back");
    const family=group.kind==="stack"?"guide":group.kind;
    const parent=back && FATopics.isIndex(family) && back.split("?")[0]===family?"#/browse/"+back:browse(family);
    const commands=(imp?.install||[]).map(v=>typeof v==="string"&&!v.includes(" ")?"npx shadcn@latest add "+v:v).filter(v=>typeof v==="string");
    const chipValues=r.colors?.length?'<div class="value-list">'+r.colors.map(c=>'<button data-color="'+esc(c.value)+'"><i style="background:'+esc(c.value)+'"></i><span>'+esc(c.role)+'</span><code>'+esc(c.value)+'</code></button>').join("")+'</div>':"";
    const description=reading?.description ?? (imp?.description || r.description || "");
    const paragraph=description?'<p>'+esc(description).replace(/`([^`\n]+)`/g,"<code>$1</code>")+'</p>':"";
    const details=Object.keys(sources.fields).length || chipValues ? '<section class="asset-section"><h2>Reference details</h2>'+fieldsTable(sources.fields)+chipValues+'</section>' : "";
    const facts=imp?.props||[],documented=imp?.documentedVariants||[],storyList=imp?.stories||[];
    const hasReferenceDetails=documented.length || facts.length || storyList.length;
    const code=showCode(p,fileList,embed?"Source code":"Example code");
    const usage=(commands.length || imp?.import)?'<section class="usage-guide"><h2>Usage</h2>'+[[ "Install",commands.join("\n") ],["Import",imp?.import]].filter(([,value])=>value).map(([label,value])=>'<div class="usage-step"><div><h3>'+label+'</h3><button type="button" data-copy-usage aria-label="Copy '+label.toLowerCase()+' code">Copy</button></div><pre tabindex="0"><code>'+esc(value)+'</code></pre></div>').join("")+'</section>':"";

    const fallback=invalid?'<p class="asset-note" role="status">That selection is unavailable. Showing '+esc(implementationLabel(variant))+(example?" · "+esc(example.label):"")+'.</p>':"";
    main.innerHTML=[
      '<div class="asset-top"><a class="back" href="'+esc(parent)+'">← '+esc(FATopics.families[family]||kinds[group.kind]||"All items")+'</a>'+saveButton({id,name:r.title})+'</div>',
      '<header class="catalog-heading asset-heading"><h1>'+esc(r.title)+'</h1>'+paragraph+'</header>',
      fallback,toolbar?'<div class="variant-toolbar">'+toolbar+'</div>':"",visual,
      example?.instructions?'<p class="example-instructions">'+esc(example.instructions)+'</p>':"",
      code,r.palette?'<a class="action-link" href="#/s/role-palette?mode='+encodeURIComponent(r.palette)+'">Explore 16 color roles →</a>':"",
      usage,
      details,
      hasReferenceDetails?'<div class="reference-disclosures">':"",
      documented.length?'<details class="asset-section"><summary>Variant properties ('+fmt(documented.length)+')</summary>'+fieldsTable(Object.fromEntries(documented.map(v=>[v.prop||v.name,(v.values||[]).join(" · ")])))+'</details>':"",
      facts.length?'<details class="asset-section"><summary>Properties ('+fmt(facts.length)+')</summary>'+fieldsTable(Object.fromEntries(facts.map(v=>[v.name,[v.type,v.description].filter(Boolean).join(" · ")])))+'</details>':"",
      storyList.length?'<details class="asset-section"><summary>Storybook stories ('+fmt(storyList.length)+')</summary><div class="story-links">'+storyList.map(s=>external(s.url,s.name)).join("")+'</div></details>':"",
      hasReferenceDetails?"</div>":"",
      sources.html
    ].join("");
    if(reading)FAReadings.bind(r);
    document.title=r.title+" · Form Archive";
    main.querySelectorAll("[data-copy-usage]").forEach(button=>button.onclick=()=>writeClipboard(button.closest(".usage-step").querySelector("code").textContent));
    const selector=document.getElementById("official-impl");
    if(selector)selector.onchange=()=>{
      const next=variants[Number(selector.value)],available=next.imp?.examples || [];
      const same=available.find(v=>v.id===example?.id);
      changeExample(exampleHref(id,next,same || available.find(v=>v.module) || available[0]),"official-impl");
    };
    const ex=document.getElementById("official-example");
    if(ex)ex.onchange=()=>changeExample(exampleHref(id,variant,examples[Number(ex.value)]),"official-example");

    if(returnControl?.hash===token){
      document.getElementById(returnControl.control)?.focus({preventScroll:true});
      returnControl=null;
    }
    if(r.kind==="palette"){
      document.querySelectorAll("[data-mode-choice]").forEach(b=>b.onclick=()=>setParam("mode",b.dataset.modeChoice));
      document.getElementById("scale-format")?.addEventListener("change",event=>setParam("scale",event.target.value));
      document.getElementById("copy-scale").onclick=()=>writeClipboard(scaleCSS(activeScale(r),current.params.get("mode")==="dark"?"dark":"light"));
      document.getElementById("download-scale").onclick=()=>download(r.id+(r.variants?"-"+activeScale(r).id:"")+".css",downloadCSS(r));
    }
    if(p==="loading")setupLoader(r);await setupCode(p,fileList);
  }
  async function storyDirectory(){
    navigation("stories","Astryx Storybook");const token=location.hash,rows=await load("stories","stories");if(token!==location.hash)return;
    main.innerHTML='<header class="catalog-heading"><h1>Astryx Storybook</h1><p>Open each state in the official Storybook.</p></header><section id="catalog-results"></section>';
    renderStoryPage(rows);
  }
  function renderStoryPage(rows){
    const q=words(current.params.get("q")||""),found=rows.filter(s=>q.every(t=>(s.title+" "+s.name).toLowerCase().includes(t)));
    const p=Math.min(Math.max(1,Math.floor(Number(current.params.get("page"))||1)),Math.max(1,Math.ceil(found.length/pageSize)));
    document.querySelector("#catalog-results").innerHTML='<div class="collection-count" tabindex="-1" role="status">'+fmt(found.length)+' states</div><div class="source-directory">'+found.slice((p-1)*pageSize,p*pageSize).map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener"><span>'+esc(s.title)+'</span><strong>'+esc(s.name)+'</strong>↗</a>').join("")+'</div>'+paginate(found.length,p);
  }
  let pageAnimation;
  function turnPage(){
    const results=document.getElementById("catalog-results");
    if(current.view==="stories")renderStoryPage(FAStore.get("stories"));else libraryRows();
    pageAnimation?.cancel();
    const count=results.querySelector(".collection-count");
    (count || results.querySelector("a"))?.focus({preventScroll:true});
    const top=results.getBoundingClientRect().top;
    const mast=document.querySelector(".mast").getBoundingClientRect().bottom;
    if(top<mast || top>innerHeight*.7) window.scrollTo({top:Math.max(0,scrollY+top-mast-12),behavior:"instant"});
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      pageAnimation=results.animate([{opacity:.55,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],{duration:170,easing:"ease-out"});
    }
  }
  function render(){
    const action=current.view==="asset"?asset(current.id):current.view==="stories"?storyDirectory():current.view==="browse"||current.view==="saved"?directoryView():home();
    Promise.resolve(action).catch(e=>{main.innerHTML='<p role="alert">'+esc(e.message)+'</p>';});
  }
  window.addEventListener("message",event=>{
    const wrap=document.getElementById("official-preview");if(!wrap||event.source!==wrap.querySelector("iframe")?.contentWindow||event.data?.type!=="form-archive:remote-media"||document.getElementById("media-note"))return;
    const note=document.createElement("p");note.id="media-note";note.textContent="Some remote images in this example use offline placeholders.";wrap.after(note);
  });
  return {index,navigation,render,libraryRows,browse,turnPage};
})();
