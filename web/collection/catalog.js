"use strict";
const FAStore=new Map(), FARequests=new Map();
window.FAData=(key,data)=>FAStore.set(key,data);
const FACollection=(()=>{
  const {list:catalog,providers,stories}=window.FAIndex;
  const index=new Map(catalog.map(r=>[r.id,r]));
  const aliases=new Map(Object.entries(window.FAIndex.assetAliases));
  const canonicalId=id=>aliases.get(id)||id;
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
    if(current.view==="browse" || current.view==="saved"){
      const args=new URLSearchParams(current.params);params.set("back",(current.view==="saved"?"saved":current.id||"all")+(args.size?"?"+args:""));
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
    const fold=(id,label,content,active)=>{
      const previous=directory.querySelector('details[data-section="'+id+'"]');
      return '<details class="providers-nav" data-section="'+id+'"'+(active||previous?.open?' open':'')+'><summary>'+label+icon("right")+'</summary>'+content+'</details>';
    };
    const moreNav=fold("categories","More categories",others.map(k=>nav(k,kinds[k],browse(k),counts[k])).join(""),others.includes(section));
    const providersList=["shadcn","astryx","loading","oklch","uupm",...Object.keys(providers).filter(p=>!["shadcn","astryx","loading","oklch","uupm"].includes(p))].map(p=>nav("p-"+p,providers[p].title,browse("",{from:p}),providers[p].count)).join("");
    const studioNav=(current.view==="studio"||(!current.view&&current.params.get("family")))?'<div class="nav-group"><h2>Studio categories</h2>'+families.map(f=>navLink(f.id,f.name,linkTo("studio",f.id,"",current.params.get("view")),countOf(f.id),true)).join("")+'</div>':"";
    directory.innerHTML='<div class="nav-group">'+mainLinks+'</div><div class="nav-group"><h2>Browse by category</h2>'+cats+moreNav+'</div><div class="nav-group nav-reference">'+fold("sources","Browse by source",providersList,section.startsWith("p-"))+nav("studio","Studio","#/studio",specimens.length)+nav("stories","Astryx Storybook","#/stories",stories)+nav("sources","Source notes","#/sources")+nav("links","Source coverage","#/links")+'</div>'+studioNav;
    directory.querySelector('[data-nav="'+CSS.escape(section)+'"]')?.setAttribute("aria-current","page");
    if(studioNav&&current.params.get("family")){directory.querySelector('[aria-current]')?.removeAttribute("aria-current");directory.querySelector('[data-family="'+CSS.escape(current.params.get("family"))+'"]')?.setAttribute("aria-current","page");}
    document.querySelector("#crumb").innerHTML='<a href="#/">Collection</a>'+icon("right")+'<span>'+esc(caption)+'</span>';
    searchPrompt("Search collection");
    field.value=current.params.get("q")||"";
  }
  function loadingTile(r){return r.markup.replace(/id="([^"]+)"/g,(_m,id)=>'id="'+r.id+"-"+id+'"').replace(/url\(#([^)]+)\)/g,(_m,id)=>"url(#"+r.id+"-"+id+")");}
  const themeProviders=new Set(["shadcn","astryx","radix-themes","base-ui","loading","number-flow"]);
  const compactControls=new Set(["button","checkbox","input","number-field","switch","toggle"]);
  function compactControl(p,rec,example){
    if(!compactControls.has(rec.id))return false;
    if(p==="base-ui")return true;
    if(p==="shadcn")return example.id===rec.id+"-demo" || example.id===rec.id+"-basic";
    if(p==="radix-themes")return example.id==="hero-1";
    if(p==="radix-primitives")return example.id.includes("/");
    return p==="astryx" && example.id==="showcase-"+rec.id+"-default";
  }
  function previewUrl(p,example,rec,options={}){
    const q=new URLSearchParams({p,x:example.export||example.exportName||"default",...options});
    if(!options.compact && p==="astryx" && ["base-typeahead","typeahead","tokenizer"].includes(rec.id))q.set("layout","suggestions");
    if(!options.compact && p==="astryx" && example.id==="example-base-typeahead-menu")q.set("filter-editor","1");
    if(p==="base-ui" && !options.compact){
      if(rec.id==="combobox" || rec.id==="autocomplete")q.set("layout","field");
    }
    if(!options.compact && p==="shadcn" && rec.id==="chart")q.set("layout","chart");
    if(!options.compact && compactControl(p,rec,example))q.set("layout","control");
    if(example.skin)q.set("skin",example.skin);
    if((themeProviders.has(p)||example.skin==="slider") && document.documentElement.dataset.theme==="dark")q.set("dark","1");
    if(example.css)q.set("sheet","1");
    if(example.preset)q.set("preset",example.preset);
    if(example.embeddedResource && !example.embeddedResource.only)q.set("external-video","1");
    if(example.module)q.set("m",example.module);if(example.style)q.set("style",example.style);if(example.direction)q.set("dir",example.direction);
    if(p==="loading"){q.set("x",rec.component);q.set("props",JSON.stringify({size:48}));}
    return "library/preview.html#"+q;
  }
  function iframe(url,title,mini=false){const args=new URLSearchParams(url.split("#")[1]);return '<iframe '+((themeProviders.has(args.get('p'))||args.get('skin')==='slider')?'data-appearance ':'')+(mini?'inert tabindex="-1" aria-hidden="true" loading="lazy"':'title="'+esc(title)+'"')+' sandbox="allow-scripts allow-same-origin allow-forms" src="'+esc(url)+'"></iframe>';}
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
    if(r.specimen && byId.has(r.specimen))return '<iframe title="'+esc(r.title)+'" '+(mini?'inert tabindex="-1" aria-hidden="true" loading="lazy" ':"")+'sandbox="allow-scripts" src="examples/'+esc(r.specimen)+'.html"></iframe>';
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
    if(!mini)return "";
    if(r.kind==="hook")return '<code class="hook-sample">'+esc(r.alias||r.title)+'()</code>';
    return '<div class="text-sample"><b>'+esc(r.group||kinds[r.kind])+'</b><span>'+esc(r.description||r.title)+'</span></div>';
  }
  function refGroups(ref){
    const groups=[[ref.group, ref.groupLabel||ref.group]];
    if(ref.formerGroup)groups.push(ref.formerGroup);
    return groups;
  }
  function familyRows(){
    const allowed=familyKeys[current.id] || [current.id];
    return catalog.filter(row=>(!current.id || allowed.includes(row.kind)) && (current.view!=="saved" || saved.has(row.id)));
  }
  function matchingRows(rows,{from,kind,group,platform,access,terms=[]}){
    return rows.filter(row=>(!from || row.providers.includes(from)) && (!kind || row.kind===kind) &&
      (!platform || row.motion?.platform===platform) && (!access || row.motion?.access===access) &&
      (!group || row.refs.some(ref=>(!from || ref.p===from) && refGroups(ref).some(pair=>pair.includes(group)))) &&
      terms.every(term=>search.get(row.id).includes(term)));
  }
  function offlineRows(rows,from){
    if(current.params.get("offline")!=="1" || !(from==="motion" || from==="magic-ui" || (!from && current.id==="motion")))return rows;
    return rows.filter(row=>row.refs.some(ref=>(!from || ref.p===from) && ref.runnable));
  }
  function filters(rows){
    const params=current.params, selected=params.get("from")||"",selectedKind=params.get("kind")||"";
    const motionIndex=current.id==="motion" && !selected;
    rows=offlineRows(rows,selected);
    const terms=words(params.get("q")||""),group=params.get("group");
    const scoped=matchingRows(rows,{from:selected,kind:selectedKind,terms});
    const availableKinds=new Set(matchingRows(rows,{from:selected,group,terms}).map(row=>row.kind));
    const kindsHere=Object.keys(kinds).filter(k=>availableKinds.has(k) || k===selectedKind);
    const filter=(id,label,options,value)=>'<label>'+label+'<select id="'+id+'"><option value="">All</option>'+options.map(([k,l])=>'<option value="'+esc(k)+'"'+(k===value?' selected':'')+'>'+esc(l)+'</option>').join("")+'</select></label>';
    const availableSources=new Set(matchingRows(rows,{kind:selectedKind,terms}).flatMap(row=>row.providers));
    const choices=Object.entries(providers).filter(([p])=>availableSources.has(p) || p===selected).map(([p,v])=>[p,v.title]);
    const groupProvider=selected || (choices.length===1 && (selectedKind || params.has("group")) ? choices[0][0] : "");
    const motion=selected==="motion", platform=motion && params.get("platform"),access=motion && params.get("access");
    const groupScope=motion?matchingRows(scoped,{platform,access}):scoped;
    const groupLabels=new Map(groupScope.flatMap(r=>r.refs.filter(f=>f.p===groupProvider && f.group).flatMap(refGroups)));
    const groups=[...groupLabels].sort((a,b)=>a[1].localeCompare(b[1],"en"));
    const topical=FATopics.isIndex(current.id);
    const indexShown=topical && FATopics.model(current.id,scoped).overview;
    const display=indexShown?"topics":params.get("display")==="names"?"names":"preview";
    const layout='<div class="catalog-layout">'+(topical?'<button data-catalog-layout="topics" aria-pressed="'+indexShown+'">Topics</button>':"")+'<button data-catalog-layout="preview" aria-pressed="'+(display==="preview")+'">Preview</button><button data-catalog-layout="names" aria-pressed="'+(display==="names")+'">List</button></div>';
    const canChoose=choices.length>1 || Boolean(selected && terms.length);
    const sourceNote=!canChoose && choices.length===1?'<span class="fixed-source">From <a href="'+browse("",{from:choices[0][0]})+'">'+esc(choices[0][1])+'</a></span>':"";
    const source=canChoose?filter("catalog-provider","Source",choices,selected):"";
    const typeOptions=kindsHere.map(k=>[k,kinds[k]]);
    let type="";
    if(typeOptions.length>1 && typeOptions.length<=3){
      const buttons=[["","All"],...typeOptions].map(([k,name])=>'<button type="button" data-catalog-kind="'+esc(k)+'" aria-pressed="'+(k===selectedKind)+'">'+esc(name)+'</button>');
      type='<div class="type-filter" role="group" aria-label="Type">'+buttons.join("")+'</div>';
    }else if(typeOptions.length>1)type=filter("catalog-kind","Type",typeOptions,selectedKind);
    const motionFilter=(key,label,scope)=>{
      const values=[...new Set(scope.map(r=>r.motion[key]))].sort();
      return filter("motion-"+key,label,values.map(v=>[v,v]),params.get(key));
    };
    const facets=motion?motionFilter("platform","Platform",matchingRows(scoped,{group,access}))+motionFilter("access","Access",matchingRows(scoped,{group,platform})):"";
    const offline=params.get("offline")==="1";
    const availability=(motion || motionIndex || selected==="magic-ui") && new Set(matchingRows(scoped,{group,platform,access}).map(row=>row.refs.some(ref=>(!selected || ref.p===selected) && ref.runnable)));
    const canRun=availability && (offline || availability.size>1);
    const local=canRun?'<label class="offline-filter"><input type="checkbox" id="offline-examples"'+(offline?' checked':'')+'>Runs offline</label>':"";
    return '<div class="catalog-filters'+(motion?' motion-filters':'')+'">'+source+sourceNote+type+(groups.length>1 || group?filter("catalog-group",motion?"Topic":"Group",groups.map(([,label])=>[label,label]),groupLabels.get(group)||group):"")+facets+local+(motion||motionIndex?"":layout)+'</div>';
  }
  function setParam(key,value){
    const params=new URLSearchParams(current.params);
    const topicsOpen=current.view==="browse" && !params.has("topic") && main.querySelector('[data-catalog-layout="topics"][aria-pressed="true"]');
    if(value)params.set(key,value);else params.delete(key);
    if(key==="from" || key==="kind"){
      params.delete("group");
      params.delete("platform");params.delete("access");
      if(key==="from" && !["motion","magic-ui"].includes(value) && !(current.id==="motion" && !value)) params.delete("offline");
      if(topicsOpen)params.set("display","topics");
    }
    params.delete("page");
    navigate("#/"+current.view+(current.id?"/"+current.id:"")+(params.size?"?"+params:""));
  }
  function paginate(total,page,limit=pageSize,compact=false){
    const max=Math.ceil(total/limit);if(max<2)return "";
    const url=n=>{const p=new URLSearchParams(current.params);p.set("page",n);return "#/"+current.view+(current.id?"/"+current.id:"")+"?"+p;};
    if(compact){
      const arrow=(n,label,iconName)=>'<a href="'+esc(url(n))+'" aria-label="'+label+'" title="'+label+'">'+icon(iconName)+'</a>';
      return '<nav class="page-shortcuts" aria-label="Result pages">'+(page>1?arrow(page-1,"Previous page","left"):"")+'<span>Page '+fmt(page)+' of '+fmt(max)+'</span>'+(page<max?arrow(page+1,"Next page","right"):"")+'</nav>';
    }
    const pages=[...new Set([1,max,page-1,page,page+1,...(page<=2?[2,3]:[]),...(page>=max-1?[max-2,max-1]:[])])].filter(n=>n>=1&&n<=max).sort((a,b)=>a-b);
    const steps=pages.map((n,i)=>{
      const gap=i && n>pages[i-1]+1?'<span aria-hidden="true">…</span>':"";
      return gap+(n===page?'<span aria-current="page" aria-label="Page '+n+'">'+fmt(n)+'</span>':'<a aria-label="Page '+n+'" href="'+esc(url(n))+'">'+fmt(n)+'</a>');
    }).join("");
    return '<nav class="pager" aria-label="Pagination">'+
      (page>1?'<a class="pager-prev" href="'+esc(url(page-1))+'">'+icon("left")+'Previous</a>':"")+
      '<div class="pager-numbers">'+steps+'</div><span class="pager-position">Page '+fmt(page)+' of '+fmt(max)+'</span>'+
      (page<max?'<a class="pager-next" href="'+esc(url(page+1))+'">Next'+icon("right")+'</a>':"")+'</nav>';
  }
  function cardInfo(row){
    const from=current.params.get("from"),refs=row.refs.filter(ref=>!from || ref.p===from);
    const names=refs.map(ref=>providers[ref.p].title);
    const source=names.slice(0,2).join(" · ")+(names.length>2?" +"+(names.length-2):"");
    const classification=current.id==="font" && main.querySelector(".fixed-source")?refs[0]?.groupLabel:"";
    const access=refs.every(ref=>ref.local==="Source link")?" · Source link":"";
    const count=from?refs.reduce((sum,ref)=>sum+(ref.count||0),0):row.count;
    const examples=count?" · "+fmt(count)+(count===1?" example":" examples"):"";
    const caption=row.motion?[refs[0]?.groupLabel,row.motion.platform,row.motion.access].join(" · "):(classification||source)+access+examples;
    const study=refs[0]?.studyLabel;
    return '<div class="asset-card-info"><a href="'+esc(itemHref(row))+'"><strong>'+esc(study || row.title)+'</strong><small>'+esc(study?source+" · "+row.title:caption)+'</small></a>'+saveButton({id:row.id,name:row.title})+'</div>';
  }
  function blockReference(row){
    return Boolean(row.motion) || ["block","template"].includes(row.kind) && row.refs.every(ref=>ref.local==="Source link" || (ref.local==="Publisher demo" && !ref.publisherPoster));
  }
  function referenceRow(row){
    const ref=row.refs[0],name=providers[ref.p].title;
    const detail=row.motion?[row.motion.platform,row.motion.access].join(" · "):ref.local==="Publisher demo"?"Publisher demo":ref.groupLabel||ref.group;
    return '<article class="block-reference"><a href="'+esc(itemHref(row))+'"><strong>'+esc(row.title)+'</strong><span>'+esc(name)+(detail?' · '+esc(detail):'')+'</span></a>'+saveButton({id:row.id,name:row.title})+'</article>';
  }
  function featuredMotion(){
    const cards=["add-to-basket","image-reveal-slider","hold-to-confirm"].map(id=>{
      const row=index.get("motion-js-"+id);
      return '<article>'+FAReadings.studyFrame({title:row.title,studyFile:row.refs[0].studyFile})+'<a href="'+esc(itemHref(row))+'">'+esc(row.title)+icon("right")+'</a></article>';
    }).join("");
    return '<section class="motion-studies" aria-labelledby="motion-study-heading"><h2 id="motion-study-heading">Try a motion study</h2><div>'+cards+'</div></section>';
  }
  function motionDirectory(rows,requestedPage){
    const patterns=new Map();
    for(const row of rows){
      const ref=row.refs[0],slug=ref.id.replace(/^(js|react|vue)-/,"");
      const key=row.motion?[slug,row.title.toLowerCase(),ref.group].join("\t"):row.id;
      if(!patterns.has(key))patterns.set(key,[]);
      patterns.get(key).push(row);
    }
    const limit=36,total=patterns.size;
    const page=Math.min(Math.max(1,Number.parseInt(requestedPage,10)||1),Math.max(1,Math.ceil(total/limit)));
    const visible=[...patterns.values()].slice((page-1)*limit,page*limit);
    const mixedAvailability=rows.some(row=>row.motion && !row.refs[0].runnable);
    const items=visible.map(editions=>{
      const first=editions.find(row=>row.count) || editions.find(row=>row.refs[0].runnable) || editions[0];
      if(!first.motion){
        const ref=first.refs[0];
        return '<article class="motion-pattern"><div><a class="motion-title" href="'+esc(itemHref(first))+'">'+esc(first.title)+'</a><small>'+esc(providers[ref.p].title)+' · '+esc(ref.groupLabel)+'</small></div>'+saveButton({id:first.id,name:first.title})+'</article>';
      }
      const access=first.motion.access,sharedAccess=editions.every(row=>row.motion.access===access);
      const local=editions.some(row=>row.refs[0].runnable);
      const meta=[current.params.has("group")?"":first.refs[0].groupLabel,sharedAccess && !current.params.has("access")?access:"",mixedAvailability && local && !current.params.has("offline")?"Runs offline":""].filter(Boolean).join(" · ");
      const variants=editions.map(row=>{
        const {platform,access}=row.motion,name=row.title+" for "+platform;
        return '<div class="motion-edition"><a href="'+esc(itemHref(row))+'" aria-label="'+esc(name)+'">'+esc(platform)+(sharedAccess?'':' <small>'+esc(access)+'</small>')+'</a>'+saveButton({id:row.id,name})+'</div>';
      }).join("");
      return '<article class="motion-pattern"><div><a class="motion-title" href="'+esc(itemHref(first))+'">'+esc(first.title)+'</a>'+(meta?'<small>'+esc(meta)+'</small>':'')+'</div><div class="motion-editions">'+variants+'</div></article>';
    }).join("");
    const mixed=rows.some(row=>!row.motion);
    const count=fmt(total)+(total===1?' pattern':' patterns')+' <span>· '+fmt(rows.length)+(mixed?(rows.length===1?' entry':' entries'):(rows.length===1?' edition':' editions'))+'</span>';
    const featured=current.id==="motion" && page===1 && [...current.params.keys()].every(key=>key==="page");
    return (featured?featuredMotion():"")+'<div class="results-heading"><div class="collection-count" tabindex="-1" role="status">'+count+'</div>'+paginate(total,page,limit,true)+'</div>'+
      (items?'<div class="motion-directory">'+items+'</div>':'<p class="empty">No matching examples.</p>')+paginate(total,page,limit);
  }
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
    const summary=ref.description.replace(/`([^`]+)`/g,"$1");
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
    const group=p.get("group");
    let rows=matchingRows(offlineRows(familyRows(),from),{from,kind,group,terms:q,platform:from==="motion" && p.get("platform"),access:from==="motion" && p.get("access")});
    const authored=((!from||studioOnly)&&!current.id&&!kind?specimens:[]).filter(r=>(!isSaved||saved.has(r.id))&&q.every(t=>searchIndex.get(r.id).includes(t))).map(s=>({studio:s,id:s.id}));
    if(q.length||isSaved)rows=[...authored,...rows];else rows.push(...authored);
    const grouped=current.view==="browse" && FATopics.isIndex(current.id);
    const topic=grouped?FATopics.model(current.id,rows):null;
    const host=document.querySelector("#catalog-results");if(!host)return;
    if(from==="motion" || (!from && current.id==="motion")){
      host.innerHTML=motionDirectory(rows,p.get("page"));
      return;
    }
    if(grouped){
      const display=topic.overview?"topics":p.get("display")==="names"?"names":"preview";
      document.querySelectorAll("[data-catalog-layout]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.catalogLayout===display)));
    }
    if(topic?.overview && topic.rows.length){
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
    }else if(!namesOnly && chunk.some(blockReference)){
      const local=chunk.filter(r=>!blockReference(r));
      const references=chunk.filter(blockReference);
      content=(local.length?'<div class="'+layout+'">'+local.map(r=>r.studio?card(r.studio):tile(r)).join("")+'</div>':"")+
        '<section class="block-references"><h2>Source references</h2>'+references.map(referenceRow).join("")+'</section>';
    }else{
      content='<div class="'+layout+'">'+chunk.map(r=>namesOnly?(r.studio?'<div class="asset-card-info"><a href="#/s/'+r.id+'">'+esc(r.studio.name)+'</a>'+saveButton(r.studio)+'</div>':cardInfo(r)):r.studio?card(r.studio):tile(r)).join("")+'</div>';
    }
    const motion=components && chunk.some(r=>componentRef(r).preview)?'<button id="gallery-motion" type="button" aria-label="Animate component previews"></button>':"";
    host.innerHTML=(topic?FATopics.path(current.id,topic):"")+'<div class="results-heading">'+count+'<div class="result-actions">'+motion+paginate(rows.length,page,limit,true)+'</div></div>'+content+(!rows.length?'<p class="empty">'+(isSaved&&!saved.size?"Save an element with its bookmark to find it here.":"No matching items.")+'</p>':"")+paginate(rows.length,page,limit);
    fillTiles();
    FAComponentGallery.observe();
  }
  function directoryView(){
    const topical=FATopics.isIndex(current.id);
    const family=familyRows(),rows=topical?FATopics.model(current.id,family).rows:family;
    const params=current.params,selected=params.get("from");
    if(topical && selected && rows.length && !matchingRows(rows,{from:selected,kind:params.get("kind")}).length){
      // Keep the bookmarked subject when its source doesn't publish anything in it.
      for(const key of ["from","group","page"])params.delete(key);
      history.replaceState(null,"",browse(current.id,Object.fromEntries(params)));
    }
    const title=current.view==="saved"?"Saved":categories.find(c=>c[0]===current.id)?.[1]||kinds[current.id]||providers[current.params.get("from")]?.title||"All items";
    navigation(current.view==="saved"?"saved":current.id||(current.params.get("from")?"p-"+current.params.get("from"):"browse"),title);
    const active=providers[current.params.get("from")],intro=FATopics.intro(current.id);
    const info=active && !current.id?'<p>'+external(active.url,"Official collection")+'</p>':intro?'<p class="collection-intro">'+esc(intro)+'</p>':"";
    main.innerHTML='<header class="catalog-heading directory-heading"><h1>'+esc(title)+'</h1>'+info+'</header>'+filters(rows)+'<section id="catalog-results"></section>';
    const offline=document.getElementById("offline-examples");
    if(offline)offline.onchange=()=>{
      setParam("offline",offline.checked?"1":"");
      document.getElementById("offline-examples")?.focus({preventScroll:true});
    };
    document.querySelectorAll("[data-catalog-layout]").forEach(b=>b.onclick=()=>{
      const style=b.dataset.catalogLayout;
      if(topical && style==="topics"){navigate(FATopics.root(current.id));return;}
      if(topical && !current.params.get("topic"))current.params.set("topic","all");
      if(topical && current.id==="guide" && current.params.has("topic") && !current.params.has("sub"))current.params.set("sub","all");
      setParam("display",style==="names"?"names":"");
    });
    for(const [id,param] of [["catalog-provider","from"],["catalog-kind","kind"],["catalog-group","group"],["motion-platform","platform"],["motion-access","access"]]){
      document.getElementById(id)?.addEventListener("change",event=>{
        setParam(param,event.target.value);
        document.getElementById(id)?.focus({preventScroll:true});
      });
    }
    main.querySelectorAll("[data-catalog-kind]").forEach(button=>button.onclick=()=>{
      const kind=button.dataset.catalogKind;
      setParam("kind",kind);
      main.querySelector('[data-catalog-kind="'+CSS.escape(kind)+'"]')?.focus({preventScroll:true});
    });
    libraryRows();
  }
  async function home(){
    navigation("home","Home");
    const shelves=[
      ["Interface",["component","block","hook","loader","motion"]],
      ["Foundations",["palettes","font","icon","style"]],
      ["Patterns & practice",["layout","product","chart","guide","reference"]]
    ];
    const categoryNames=Object.fromEntries(categories);
    const contents=shelves.map(([name,ids])=>'<section><h3>'+name+'</h3>'+ids.map(id=>
      '<a href="'+(id==="palettes"?"#/palettes":browse(id))+'"><span>'+esc(categoryNames[id]||kinds[id])+'</span><small>'+fmt(number(id))+'</small></a>'
    ).join("")+'</section>').join("");
    const samples=[["component-switch","Switch","Control"],["loading-orbit","Orbit","Loader"],["oklch-indigo","Indigo","Color scale"]];
    const specimensHTML=samples.map(([id,name,kind])=>'<div class="sample-row"><div class="sample-art" data-sample="'+id+'"></div><a href="'+assetHref(id)+'"><span>'+kind+'<strong>'+name+'</strong></span>'+icon("right")+'</a></div>').join("");
    const ordered=Object.entries(providers).sort(([,a],[,b])=>a.title.localeCompare(b.title,"en"));
    const sourceLinks=ordered.map(([id,p])=>'<a href="'+browse("",{from:id})+'"><span>'+esc(p.title)+'</span><small>'+fmt(p.count)+'</small></a>').join("");
    main.innerHTML='<header class="archive-intro"><div><h1>Form Archive</h1><p>A reference library for interface design. Explore working components, motion studies, and color systems, then take the pieces into your own work.</p><a class="archive-enter" href="#/browse">Browse all '+fmt(catalog.length+specimens.length)+' items '+icon("arrow")+'</a></div><nav class="specimen-sheet" aria-label="Selected specimens">'+specimensHTML+'</nav></header>'+
      '<section class="archive-contents"><h2>Browse by category</h2><div class="contents-columns">'+contents+'</div></section>'+
      '<details class="archive-sources"><summary>Browse by source <span>'+fmt(ordered.length)+' collections</span>'+icon("down")+'</summary><div class="source-index">'+sourceLinks+'</div><a class="coverage-link" href="#/links">Source coverage '+icon("arrow")+'</a></details>';
    const sheet=main.querySelector(".specimen-sheet");
    const ref=componentRef(index.get("component-switch"));
    sheet.querySelector('[data-sample="component-switch"]').innerHTML=iframe(previewUrl(ref.p,ref.preview,{}),"Try the Switch");
    const indigo=oklchPalettes.find(p=>p.id==="indigo");
    sheet.querySelector('[data-sample="oklch-indigo"]').innerHTML='<div class="strips">'+indigo.colors.map((color,i)=>'<button type="button" style="--pigment:'+esc(color)+'" data-color="'+esc(color)+'" aria-label="Copy Indigo '+(i+1)+'" title="Copy '+esc(color)+'"></button>').join("")+'</div>';
    const orbit=await record(index.get("loading-orbit").refs[0]);
    if(sheet.isConnected)sheet.querySelector('[data-sample="loading-orbit"]').innerHTML=loadingTile(orbit);
  }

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
  function download(file,value,type="text/plain;charset=utf-8"){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([value],{type}));a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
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
  });
  function showCode(files,heading,previewFile,editable=false,prefix="source"){
    if(!files.length)return "";
    const options=files.map((file,i)=>'<option value="'+i+'" data-path="'+esc(file)+'"'+(file===previewFile?' data-preview-file':'')+'>'+esc(file.split("/").pop())+(file===previewFile?' · Preview':'')+'</option>').join("");
    const file=files.length===1?'<code class="single-file">'+esc(files[0].split("/").pop())+'</code>':
      '<select data-source-file id="'+prefix+'-file" aria-label="File">'+options+'</select>';
    const edit=editable?'<button type="button" data-edit-study aria-expanded="false" aria-controls="study-editor" disabled>Edit HTML</button>':"";
    return '<section class="source-code"><h2>'+esc(heading)+'</h2><div class="code-reader"><div class="file-tools">'+file+'<div class="file-actions">'+edit+'<button id="'+prefix+'-copy" disabled>Copy</button><button id="'+prefix+'-download" disabled>Download</button></div></div><pre tabindex="0"><code id="'+prefix+'-code"></code></pre>'+(editable?FAPreviewEditor.studyControls():"")+'</div></section>';
  }
  function bindStudyEditor(file,initial){
    const host=document.getElementById("study-editor"),toggle=main.querySelector("[data-edit-study]");
    const original=main.querySelector(".code-reader pre");
    let frame=main.querySelector(".gallery-study iframe");
    let applied=null;
    function preview(html){
      // Each run starts a fresh document so Back still returns to the collection.
      const next=frame.cloneNode(false);
      if(html===null)next.removeAttribute("srcdoc");
      else next.srcdoc=FAPreviewEditor.localDocument(html);
      frame.replaceWith(next);
      frame=next;
    }
    FAPreviewEditor.bind(host,{
      key:"study/"+file,initial,
      apply(html){applied=html;if(!host.hidden)preview(html);},
      exportValue(html){download(file.split("/").pop().replace(/\.html$/,"-edited.html"),html,"text/html;charset=utf-8");}
    });
    toggle.disabled=false;
    toggle.onclick=()=>{
      const editing=host.hidden;
      host.hidden=!editing;
      original.hidden=editing;
      toggle.setAttribute("aria-expanded",String(editing));
      toggle.textContent=editing?"View original":"Edit HTML";
      if(applied!==null)preview(editing?applied:null);
      for(const button of toggle.parentElement.querySelectorAll("#source-copy,#source-download"))button.hidden=editing;
      if(editing)host.querySelector("textarea").focus({preventScroll:true});
    };
  }
  async function setupCode(p,files,readFile=file=>source(p,file),prefix="source"){
    if(!files.length)return;const select=document.getElementById(prefix+"-file"),box=document.getElementById(prefix+"-code");
    const copy=document.getElementById(prefix+"-copy"),save=document.getElementById(prefix+"-download");
    async function update(){
      const file=files[Number(select?.value||0)];
      box.textContent="Loading…";
      copy.disabled=save.disabled=true;
      const current=()=>box.isConnected && files[Number(select?.value||0)]===file;
      try{
        const value=await readFile(file);
        if(!current())return;
        box.textContent=value;
        if(p==="form-archive")bindStudyEditor(file,value);
        copy.onclick=()=>writeClipboard(value);
        save.onclick=()=>download(file.split("/").pop(),value);
        copy.disabled=save.disabled=false;
      }catch(e){if(current())box.textContent=e.message;}
    }
    if(select)select.onchange=update;
    await update();
  }
  function publicRegistry(row){
    if(row.fields?.["Scope of use"]!=="public")return [];
    const entries=new Map();
    for(const item of [...(row.registryEntries||[]),...(row.publicLinks||[]),{url:row.fields.Registry}]){
      const id=/^https:\/\/ui\.aceternity\.com\/registry\/([a-z0-9-]+)\.json$/.exec(item.url)?.[1];
      if(id)entries.set(id,{id,url:item.url});
    }
    return [...entries.values()];
  }
  function onlineSource(){
    return '<section class="online-source" aria-label="Publisher source"><div><h2>Original source</h2><p>Read the files from Aceternity’s public registry.</p></div><button type="button">Load source</button><p role="status" aria-live="polite"></p></section>';
  }
  async function readRegistryFiles(entry){
    const response=await fetch(entry.url,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:AbortSignal.timeout(16000)});
    if(!response.ok)throw Error("The publisher’s source is unavailable (HTTP "+response.status+").");
    const item=await response.json();
    const files=(item.name===entry.id && Array.isArray(item.files)?item.files:[]).filter(f=>typeof f?.path==="string" && typeof f.content==="string" && f.content.trim());
    if(!files.length)throw Error("The registry entry has no readable files.");
    return files;
  }
  function bindOnlineSource(entries,prefix){
    const panel=main.querySelector(".online-source");
    const button=panel.querySelector("button"),status=panel.querySelector('[role="status"]');
    button.onclick=async()=>{
      if(!navigator.onLine){status.textContent="Connect to the internet to read the publisher’s files.";return;}
      button.disabled=true;status.textContent="Loading source…";
      try{
        const results=await Promise.allSettled(entries.map(readRegistryFiles));
        if(!panel.isConnected)return;
        const files=new Map(),byPath=new Map(),unavailable=[];
        results.forEach((result,i)=>{
          if(result.status==="rejected"){unavailable.push(entries[i].id);return;}
          for(const file of result.value){
            if(!byPath.has(file.path))byPath.set(file.path,new Set());
            if(byPath.get(file.path).has(file.content))continue;
            byPath.get(file.path).add(file.content);
            files.set((entries.length>1?entries[i].id+"/":"")+file.path,file.content);
          }
        });
        if(!files.size)throw results[0].reason;
        const paths=[...files.keys()];
        panel.innerHTML=showCode(paths,"Original source",null,false,prefix)+(unavailable.length?'<p role="status">Unavailable from the publisher: '+esc(unavailable.join(", "))+'</p>':"");
        await setupCode(null,paths,file=>files.get(file),prefix);
      }catch(error){
        if(panel.isConnected){status.textContent=error.name==="TypeError" || error.name==="TimeoutError" ? "Couldn’t reach the registry. Try again or open the publisher’s link below." : error.message;button.disabled=false;}
      }
    };
  }
  function assetSources(provider,row,imp,example,group) {
    const links=new Map();
    function add(url,label) {
      if (!url || !label || links.has(url)) return;
      if (!/^(?:https?:\/\/|#\/|library\/notices\/)/.test(url)) return;
      if(label==="Registry" && /\.json(?:[?#]|$)/i.test(url)){
        if(imp?.files?.length && imp.install?.length)return;
        label="Registry manifest (JSON)";
      }
      links.set(url,label);
    }
    add(imp?.url || row.url,row.publicPreview ? "Implementation (Magic UI Pro)" : row.linkLabel || ((row.archiveStudy || (provider==="aceternity-ui" && row.kind==="block" && row.url?.includes("/blocks/"))) ? "Official block preview" : "Documentation"));
    if(row.publicPreview){
      add(row.publicPreview.url,"Open publisher demo");
      if(row.publicPreview.recording)links.set("library/"+row.publicPreview.recording,"Recorded hover (offline)");
    }
    add(example?.url,"Original example");
    add(example?.sandboxUrl,"Open in CodeSandbox");
    for(const link of row.publicLinks || []) {
      const entry=provider==="aceternity-ui" && row.fields?.["Scope of use"]==="paid" && row.registryEntries?.find(item=>item.url===link.url);
      add(link.url,entry ? (row.registryEntries.length>1?"Registry · "+entry.id:"Official registry entry") : link.label);
    }
    if(imp?.parent && index.has("component-"+imp.parent))add(assetHref("component-"+imp.parent)+"?from=astryx","Parent component · "+index.get("component-"+imp.parent).title);
    add(row.external,row.externalLabel || (row.kind==="font"?"Original typeface":"Official preview"));
    add(row.localHref,row.localLabel || "Open in the collection");
    const rights=row.rightsUrl || (provider==="magic-ui" && (row.access==="paid" || row.group?.startsWith("Pro · ")) ? providers[provider].license.proSource.url : "");
    if(rights)add(rights,"Usage terms");
    else if(providers[provider].hasNotice && (!["link","paid"].includes(row.access) || row.sourceFiles?.length))add("library/notices/"+provider+".txt","Source license");
    if(row.guidance?.sourceUrl)add(row.guidance.sourceUrl,"Original source");
    const directory=provider==="shadcn" && row.group==="Registry Directory";
    if(directory)add("https://ui.shadcn.com/r/registries.json","Listed by shadcn/ui");
    if(row.registryCatalog)add("https://7ovr.com/license","7Ovr license");
    if(row.glyph)add("library/notices/phosphor.txt","Icon license");
    if(row.sample)add("library/notices/font-"+row.sample.license+".txt","Typeface license");
    const fields={};
    const registryId=row.archiveStudy?'<p class="asset-note">Registry ID <code>'+esc(row.registryEntries.map(entry=>entry.id).join(", "))+'</code></p>':"";
    if(row.archiveStudy)add(providers[provider].license.proLicense,"Original code license");
    for(const [key,value] of Object.entries(row.fields || {})) {
      if(typeof value==="string" && /^https?:\/\/\S+$/.test(value) && !(/\{[^}]+\}/.test(value)))add(value,key);
      else if(!(key==="Documentation examples" && typeof value==="number") && value!=null && value!=="")fields[key]=value;
    }
    const access=fields["Scope of use"];
    delete fields["Scope of use"];delete fields["Source category"];
    const primary=imp?.url || row.url || providers[provider].url, providerName=directory?row.title:providers[provider].title;
    const docLabel=links.get(primary) || "Publisher website";
    links.delete(primary);
    const anchor=(url,text,label)=>'<a href="'+esc(url)+'"'+(label?' aria-label="'+esc(label)+'"':"")+(url.startsWith("#")?'':' target="_blank" rel="noopener noreferrer"')+'>'+esc(text)+'</a>';
    const items=[...links].map(([url,label])=>'<li>'+anchor(url,label)+'</li>');
    const rest=group.providers.filter(id=>id!==provider);
    const other=rest.length?'<p class="other-sources">Also available from '+rest.map(id=>{
      const params=new URLSearchParams({from:id});
      if(current.params.has("back"))params.set("back",current.params.get("back"));
      return '<a href="'+esc(assetHref(group.id)+"?"+params)+'">'+esc(providers[id].title)+'</a>';
    }).join(", ")+'</p>':"";
    const publisherText=provider==="mobbin"?"View on Mobbin ↗":providerName;
    const publisher=primary && /^(https?:\/\/|#\/)/.test(primary)?anchor(primary,publisherText,provider==="mobbin"?"View "+row.title+" on Mobbin":providerName+" · "+docLabel):esc(providerName);
    const html='<footer class="asset-citations" aria-label="Sources"><div class="citation-row"><p class="source-name">'+publisher+'</p>'+(access==="paid"?'<span class="source-meta">Paid implementation</span>':"")+(items.length?'<ul aria-label="Source links">'+items.join("")+'</ul>':"")+'</div>'+registryId+(example?.adaptation?'<p class="asset-note">'+esc(example.adaptation)+'</p>':"")+other+'</footer>';
    return {html,fields};
  }
  function implementationLabel(v) {
    const name=providers[v.p].title;
    return !v.imp || v.imp.label===name || v.imp.label==="React" ? name : name+" · "+v.imp.label;
  }
  function assetTrail(group) {
    const category=kind=>({palette:"palettes",stack:"guide",pairing:"font",template:"block"})[kind]||kind;
    const [origin,query]=(current.params.get("back") || "").split("?");
    const valid=origin==="all" || origin==="saved" || origin==="palettes" || Object.hasOwn(kinds,origin);
    const kind=valid?origin:category(group.kind);
    const params=new URLSearchParams(valid?query:"");
    if(!valid && current.params.has("from"))params.set("from",current.params.get("from"));
    const base=kind==="saved"?"#/saved":kind==="palettes"?"#/palettes":browse(kind==="all"?"":kind);
    const from=params.get("from");
    const label=kind==="saved"?"Saved":kind==="all"?(providers[from]?.title||"All items"):categories.find(([k])=>k===kind)?.[1]||kinds[kind];
    const topic=valid?params.get("topic"):group.topic;
    const topicTitle=window.FAIndex.topics.labels[topic]?.title;
    const parts=[];
    const add=(name,href)=>parts.push('<a href="'+esc(href)+'">'+esc(name)+'</a>');
    const originUrl=base+(params.size?"?"+params:"");
    if(topicTitle && FATopics.isIndex(kind)){
      add(label,base);
      const sub=params.get("sub");
      if(sub && sub!=="all"){
        const parent=new URLSearchParams(params);parent.delete("sub");parent.delete("page");
        add(topicTitle,base+"?"+parent);
        add(FATopics.subtopicName(sub),originUrl);
      }else{
        params.set("topic",topic);
        add(topicTitle,base+"?"+params);
      }
    }else add(label,originUrl);
    const section=kind==="all"?(providers[from]?"p-"+from:"browse"):category(kind);
    return {links:parts.join(icon("right")),section};
  }
  function exampleHref(id,variant,example) {
    const params=new URLSearchParams(current.params);
    params.set("impl",variant.p+(variant.imp?"/"+variant.imp.id:""));
    if(example)params.set("example",example.id);else params.delete("example");
    if(params.has("from"))params.set("from",variant.p);
    return assetHref(id)+"?"+params;
  }

  let returnControl;
  let cancelPendingFrame;
  // An iframe reloads if it is removed and reinserted. Keep the stage mounted and
  // replace its siblings once the incoming document has drawn its first frame.
  async function displayAsset(html,id,token) {
    const active=main.querySelector("#official-preview");
    const template=document.createElement("template");template.innerHTML=html;
    const target=template.content.querySelector("#official-preview");
    cancelPendingFrame?.();
    if(!active || !target || target.parentNode!==template.content || active.dataset.asset!==id){
      main.replaceChildren(template.content);
      return true;
    }
    const marker=document.createComment("preview");
    const reader=main.querySelector(".source-code");
    if(reader){reader.inert=true;reader.setAttribute("aria-busy","true");}
    target.replaceWith(marker);
    const next=target.querySelector("iframe");
    target.removeAttribute("id");
    target.setAttribute("data-pending-stage","");
    target.style.inlineSize=active.offsetWidth+"px";
    target.inert=true;target.setAttribute("aria-hidden","true");
    const completed=await new Promise(resolve=>{
      let timer;
      function finish(ready){
        clearTimeout(timer);
        window.removeEventListener("message",receive);
        cancelPendingFrame=null;
        if(reader){reader.inert=false;reader.removeAttribute("aria-busy");}
        if(!ready)target.remove();
        resolve(ready);
      }
      function receive(event){
        if(event.source===next.contentWindow && event.data?.type==="form-archive:detail-ready")finish(true);
      }
      cancelPendingFrame=()=>finish(false);
      window.addEventListener("message",receive);
      active.after(target);
      // A publisher example may intentionally render nothing or fail during initialization.
      timer=setTimeout(()=>finish(true),5000);
    });
    if(!completed || token!==location.hash || !active.isConnected){target.remove();return false;}
    for(const node of [...main.children])if(node!==target)node.remove();
    target.id="official-preview";target.removeAttribute("data-pending-stage");target.removeAttribute("aria-hidden");
    target.style.removeProperty("inline-size");target.inert=false;next.dataset.prepared="";
    let pastStage=false;
    for(const node of [...template.content.childNodes]){
      if(node===marker)pastStage=true;
      else if(pastStage)main.append(node);
      else target.before(node);
    }
    return true;
  }
  function changeExample(hash,keyboard){
    const bar=main.querySelector(".example-tabs,.example-toolbar");
    returnControl={hash,scroll:scrollY,top:bar.getBoundingClientRect().top,keyboard,style:document.activeElement.matches(".example-styles a")};
    navigate(hash);
  }
  async function asset(id){
    const group=index.get(id);if(!group){main.innerHTML='<h1>Item not found</h1>';return;}
    const token=location.hash;const rows=await Promise.all(group.refs.map(record));if(token!==location.hash)return;
    const refs=group.refs.map((ref,i)=>({ref,r:rows[i]}));const variants=refs.flatMap(({r,ref})=>(r.implementations?.length?r.implementations:[null]).map(imp=>({p:ref.p,r,imp})));
    for(const v of variants){v.providerName=providers[v.p].title;v.name=implementationLabel(v);}
    const uid=v=>v.p+(v.imp?"/"+v.imp.id:"");
    const preferred=current.params.get("impl"), requested=current.params.get("example"), from=current.params.get("from");
    const candidates=from?variants.filter(v=>v.p===from):variants;
    const runnable=v=>v.imp?.examples?.some(ex=>ex.module || v.p==="loading");
    const byProvider=candidates.find(v=>v.p==="shadcn" && runnable(v)) || candidates.find(runnable) || candidates[0] || variants[0];
    const matchesExample=v=>v.imp?.examples?.some(ex=>ex.id===requested);
    const matched=!preferred && requested && !matchesExample(byProvider) && candidates.find(matchesExample);
    const variant=variants.find(v=>uid(v)===preferred) || matched || byProvider;
    const {p,r,imp}=variant, examples=imp?.examples || [];
    const example=examples.find(v=>v.id===requested) || examples.find(v=>v.id===r.defaultExample) || examples.find(v=>v.module || p==="loading") || examples[0];
    const invalid=(preferred && uid(variant)!==preferred) || (requested && example?.id!==requested);
    if(invalid || (from && from!==p))history.replaceState(null,"",exampleHref(id,variant,example));
    let fileList=r.studyFile?[r.studyFile]:[...new Set([example?.displayFile,example?.previewFile,example?.file,...(example?.files||[]),...(imp?.files||[]),...(r.sourceFiles||[]),imp?.docs].filter(Boolean))];
    let sourceProvider=r.studyFile?"form-archive":p;
    const trail=assetTrail(group);
    navigation(trail.section,r.title);
    const embed=Boolean(example && (example.module || p==="loading"));
    const preview=embed?previewUrl(p,example,r):"";
    const toolbar=FAExamples.toolbar(variants,variant,example,(v,item)=>exampleHref(id,v,item));
    const reading=FAReadings.asset(p,r);
    let visual="";
    if(r.offlineMotion){
      const edition=r.offlineMotion;
      sourceProvider="motion-public";fileList=[edition.sourceFile];
      visual='<figure class="motion-original"><figcaption>Motion · '+esc(edition.platform)+' example</figcaption><iframe src="library/'+esc(edition.file)+'" sandbox="allow-scripts" title="'+esc(r.title+" — "+edition.platform)+'"></iframe></figure>';
    }else if(r.relatedAsset){
      const related=index.get(r.relatedAsset),ref=related?.refs.find(ref=>(ref.preview || ref.count) && ref.p===r.relatedProvider) || related?.refs.find(ref=>ref.preview);
      if(ref){
        const recordRow=await record(ref);
        if(token!==location.hash)return;
        const parentImpl=recordRow.implementations.find(v=>v.id===ref.preview?.impl) || recordRow.implementations.find(v=>v.examples.some(ex=>ex.module));
        const demo=parentImpl.examples.find(v=>v.id===ref.preview?.id) || parentImpl.examples.find(v=>v.module);
        sourceProvider=ref.p;
        fileList=[...new Set([demo.displayFile,demo.previewFile,demo.file,...(demo.files||[])].filter(Boolean))];
        const author=providers[ref.p].title+(recordRow.motionGallery?" · "+recordRow.motionGallery.platform:"");
        visual='<figure class="related-specimen"><figcaption>Related example · <a href="'+assetHref(related.id)+'?from='+esc(ref.p)+'">'+esc(related.title)+' · '+esc(author)+'</a></figcaption><div class="official-frame" id="official-preview" data-asset="'+esc(id)+'" data-example="'+esc(demo.id)+'">'+iframe(previewUrl(ref.p,demo,recordRow),related.title+' — '+author)+'</div></figure>';
      }
    }else if(r.archiveLink)visual='<p class="reference-destination"><a href="#/'+esc(r.archiveLink.route)+'">'+esc(r.archiveLink.label)+' →</a></p>';
    else if(reading)visual=reading.visual;
    else if(r.kind==="palette")visual=palettePanel(r);
    else if(embed)visual='<div class="official-frame" id="official-preview" data-asset="'+esc(id)+'" data-example="'+esc(example.id)+'">'+iframe(preview,r.title+' — '+example.label)+'</div>'+(p==="loading"?loaderControls(r):"");
    else if(r.specimen)visual='<div class="official-frame">'+typedPreview(p,r,false)+'</div>';
    else if(r.vector)visual='<div class="vector-preview"><img src="library/radix-icons/'+esc(r.id)+'.svg" alt="'+esc(r.title)+'"><a class="button-link" href="library/radix-icons/'+esc(r.id)+'.svg" download>Download SVG</a></div>';
    else if(r.glyph)visual='<div class="glyph-weights">'+r.weights.map(w=>'<figure><img src="'+glyph(r,w)+'" alt="'+esc(w)+'"><figcaption>'+esc(w)+' <a href="'+glyph(r,w)+'" download>SVG ↓</a></figcaption></figure>').join("")+'</div>';
    else if(!imp){const sample=typedPreview(p,r,false);if(sample)visual='<div class="detail-art">'+sample+'</div>';}
    const sources=assetSources(p,r,imp,example,group);
    if(reading)for(const key of reading.used)delete sources.fields[key];
    document.getElementById("crumb").innerHTML=trail.links+icon("right")+'<span aria-current="page">'+esc(r.title)+'</span>';
    const commands=(imp?.install||[]).map(v=>typeof v==="string"&&!v.includes(" ")?"npx shadcn@latest add "+v:v).filter(v=>typeof v==="string");
    const chipValues=r.colors?.length?'<div class="value-list">'+r.colors.map(c=>'<button data-color="'+esc(c.value)+'"><i style="background:'+esc(c.value)+'"></i><span>'+esc(c.role)+'</span><code>'+esc(c.value)+'</code></button>').join("")+'</div>':"";
    const implementationDescription=imp?.description || r.description || "";
    const family=group.providers.length>1 && r.kind==="component";
    const shared=family && (group.refs.find(ref=>ref.p==="shadcn" && ref.description) || group.refs.find(ref=>ref.description));
    const description=reading?.description ?? (shared?.description || r.caption || implementationDescription);
    const sentences=imp && description.length>240 ? [...new Intl.Segmenter("en",{granularity:"sentence"}).segment(description)].map(part=>part.segment) : [description];
    const prose=text=>esc(text).replace(/`([^`\n]+)`/g,"<code>$1</code>");
    const paragraph=description?'<p>'+prose(sentences.slice(0,2).join("").trim())+'</p>':"";
    const usageNote=shared && description!==implementationDescription ? implementationDescription : sentences.slice(2).join("").trim();
    const details=Object.keys(sources.fields).length || chipValues ? '<section class="asset-section"><h2>Reference details</h2>'+fieldsTable(sources.fields)+chipValues+'</section>' : "";
    const facts=imp?.props||[],documented=imp?.documentedVariants||[],storyList=imp?.stories||[];
    const hasReferenceDetails=documented.length || facts.length || storyList.length;
    const online=p==="aceternity-ui"?publicRegistry(r):[];
    const codeTitle=r.studyFile?"Study source":r.offlineMotion?r.offlineMotion.platform+" source":r.relatedAsset?providers[sourceProvider].title+" example source":"Source code";
    const code=showCode(fileList,codeTitle,example?.previewFile,Boolean(r.studyFile));
    const extraSource=r.publishedFile && !fileList.includes(r.publishedFile);
    const usage=(commands.length || imp?.import || usageNote)?'<section class="usage-guide"><h2>Usage</h2>'+(usageNote?'<p class="usage-note">'+prose(usageNote)+'</p>':"")+[[ "Install",commands.join("\n") ],["Import",imp?.import]].filter(([,value])=>value).map(([label,value])=>'<div class="usage-step"><div><h3>'+label+'</h3><button type="button" data-copy-usage aria-label="Copy '+label.toLowerCase()+' code">Copy</button></div><pre tabindex="0"><code>'+esc(value)+'</code></pre></div>').join("")+'</section>':"";

    const previousIndex=FAExamples.snapshot(id);
    const fallback=invalid?'<p class="asset-note" role="status">That selection is unavailable. Showing '+esc(implementationLabel(variant))+(example?" · "+esc(example.label):"")+'.</p>':"";
    const gallery=r.motionGallery?FAReadings.motionGallery(r):"";
    const html=[
      '<nav class="asset-trail" aria-label="Collection path">'+trail.links+'</nav>',
      '<header class="catalog-heading asset-heading"><div class="asset-title"><h1>'+esc(family?group.title:r.title)+'</h1>'+saveButton({id,name:r.title})+'</div>'+paragraph+'</header>',
      fallback,toolbar,visual,
      preview && p==="magic-ui" && ["blur-fade","text-animate","typing-animation","number-ticker","animated-beam"].includes(r.id)?'<button type="button" class="preview-replay">Replay animation</button>':"",
      preview && !reading && !example?.embeddedResource?.only ? FAPreviewEditor.markup("CSS") : "",
      example?.embeddedResource?'<p class="asset-note embedded-resource">'+(example.embeddedResource.only?"This example embeds an external page. ":"The dialog plays a hosted video. ")+external(example.embeddedResource.url,example.embeddedResource.label)+'</p>':"",
      example?.instructions?'<p class="example-instructions">'+esc(example.instructions)+'</p>':"",
      !visual?gallery:"",
      code,online.length?onlineSource():"",
      extraSource && !code?showCode([r.publishedFile],"Motion source"): "",
      extraSource && code?'<details class="publisher-code"><summary>Original '+esc(r.publishedFile.endsWith(".svelte")?"Svelte":r.motionGallery.platform)+' source</summary>'+showCode([r.publishedFile],"Motion source",null,false,"publisher")+'</details>':"",
      visual?gallery:"",
      r.publicPreview?FAReadings.publisherPreview():"",
      r.palette?'<a class="action-link" href="#/s/role-palette?mode='+encodeURIComponent(r.palette)+'">Explore 16 color roles →</a>':"",
      usage,
      details,
      hasReferenceDetails?'<div class="reference-disclosures">':"",
      documented.length?'<details class="asset-section"><summary>Variant properties <small>'+fmt(documented.length)+'</small></summary>'+fieldsTable(Object.fromEntries(documented.map(v=>[v.prop||v.name,(v.values||[]).join(" · ")])))+'</details>':"",
      facts.length?'<details class="asset-section"><summary>Properties <small>'+fmt(facts.length)+'</small></summary>'+fieldsTable(Object.fromEntries(facts.map(v=>[v.name,[v.type,v.description].filter(Boolean).join(" · ")])))+'</details>':"",
      storyList.length?'<details class="asset-section"><summary>Storybook <small>'+fmt(storyList.length)+'</small></summary><ul class="story-directory" aria-label="Stories on the publisher’s Storybook">'+storyList.filter(s=>/^https?:\/\//.test(s.url)).map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.name)+'</a></li>').join("")+'</ul></details>':"",
      hasReferenceDetails?"</div>":"",
      sources.html
    ].join("");
    if(!await displayAsset(html,id,token) || token!==location.hash)return;
    const replay=main.querySelector(".preview-replay");
    if(replay)replay.onclick=()=>{
      const frame=main.querySelector("#official-preview iframe");
      frame.contentWindow.postMessage({type:"form-archive:replay"},"*");
    };
    if(reading || r.motionGallery)FAReadings.bind(r,writeClipboard);
    const editor=main.querySelector("details.preview-editor");
    if(editor)FAPreviewEditor.bindCSS(editor,main.querySelector("#official-preview iframe"),id+"/"+uid(variant)+"/"+example.id);
    if(online.length)bindOnlineSource(online,fileList.length?"publisher":"source");
    if(extraSource)await setupCode("motion-public",[r.publishedFile],undefined,code?"publisher":"source");
    if(token!==location.hash)return;
    document.title=r.title+" · Form Archive";
    main.querySelectorAll("[data-copy-usage]").forEach(button=>button.onclick=()=>writeClipboard(button.closest(".usage-step").querySelector("code").textContent));
    FAExamples.bind(id,variants,variant,example,(next,item,keyboard)=>changeExample(exampleHref(id,next,item),keyboard),previousIndex);
    if(returnControl?.hash===token){
      const active=(returnControl.style && main.querySelector(".example-styles [aria-current]")) || main.querySelector(".example-tabs [aria-current],#example-switch");
      const bar=main.querySelector(".example-tabs,.example-toolbar");
      if(active && !previousIndex){
        if(!returnControl.keyboard)active.dataset.pointerFocus="";
        active.focus({preventScroll:true});
        active.addEventListener("keydown",()=>active.removeAttribute("data-pointer-focus"),{once:true});
        active.addEventListener("blur",()=>active.removeAttribute("data-pointer-focus"),{once:true});
      }
      if(bar && returnControl.scroll>0)window.scrollBy({top:bar.getBoundingClientRect().top-returnControl.top,behavior:"instant"});
      returnControl=null;
    }
    if(r.kind==="palette"){
      document.querySelectorAll("[data-mode-choice]").forEach(b=>b.onclick=()=>setParam("mode",b.dataset.modeChoice));
      document.getElementById("scale-format")?.addEventListener("change",event=>setParam("scale",event.target.value));
      document.getElementById("copy-scale").onclick=()=>writeClipboard(scaleCSS(activeScale(r),current.params.get("mode")==="dark"?"dark":"light"));
      document.getElementById("download-scale").onclick=()=>download(r.id+(r.variants?"-"+activeScale(r).id:"")+".css",downloadCSS(r));
    }
    if(p==="loading")setupLoader(r);await setupCode(sourceProvider,fileList);
  }
  async function storyDirectory(){
    navigation("stories","Astryx Storybook");
    searchPrompt("Search Storybook");
    main.innerHTML='<header class="catalog-heading directory-heading"><h1>Astryx Storybook</h1><p class="collection-intro">Explore component states in the official Storybook.</p></header><section id="catalog-results"></section>';
    const host=document.getElementById("catalog-results"),rows=await load("stories","stories");
    if(!host.isConnected)return;
    renderStoryPage(rows);
  }
  const storySections={core:"Core components",a11y:"Accessibility",charts:"Charts",lab:"Lab",richtext:"Rich text",vega:"Vega"};
  function storyHref(section,group,all=false){
    const p=new URLSearchParams();
    if(section)p.set("section",section);
    if(group)p.set("group",group);
    if(all)p.set("list","all");
    return "#/stories"+(p.size?"?"+p:"");
  }
  function renderStoryPage(rows){
    const params=current.params,q=words(params.get("q")||""),section=params.get("section")||"",group=params.get("group")||"";
    const sections=new Map(),groups=new Map(),found=[];
    for(const story of rows){
      const [root,...rest]=story.title.split("/"),key=root.toLowerCase(),topic=rest.join("/") || root;
      if(section && key!==section || group && group!==topic)continue;
      const searchable=(story.title+" "+(storySections[key]||root)+" "+story.name).toLowerCase();
      if(!q.every(term=>searchable.includes(term)))continue;
      sections.set(key,(sections.get(key)||0)+1);
      groups.set(topic,(groups.get(topic)||0)+1);
      found.push(story);
    }
    const path=section||group||params.has("list")?'<nav class="topic-path" aria-label="Storybook path"><a href="#/stories">Storybook</a>'+
      (section?' / '+(group?'<a href="'+esc(storyHref(section))+'">'+esc(storySections[section]||section)+'</a>':esc(storySections[section]||section)):' / All states')+(group?' / '+esc(group.replaceAll("/"," / ")):"")+'</nav>':"";
    const count='<span class="collection-count" tabindex="-1" role="status">'+fmt(found.length)+(found.length===1?' state':' states')+'</span>';
    const host=document.getElementById("catalog-results");
    if(!group && !q.length && !params.has("list") && !params.has("page") && found.length){
      const items=section?[...groups].sort(([a],[b])=>a.localeCompare(b,"en")):Object.keys(storySections).filter(key=>sections.has(key)).map(key=>[key,sections.get(key)]);
      const links=items.map(([key,n])=>'<a href="'+esc(section?storyHref(section,key):storyHref(key))+'"><strong>'+esc(section?key.replaceAll("/"," / "):storySections[key])+'</strong><small>'+fmt(n)+'</small>'+icon("right")+'</a>');
      host.innerHTML=path+'<div class="index-line"><h2>'+(section?'Story groups':'Collections')+'</h2>'+count+'<a href="'+esc(storyHref(section,"",true))+'">View all states '+icon("arrow")+'</a></div><div class="story-index">'+links.join("")+'</div>';
      return;
    }
    const p=Math.min(Math.max(1,Math.floor(Number(current.params.get("page"))||1)),Math.max(1,Math.ceil(found.length/pageSize)));
    const onPage=Map.groupBy(found.slice((p-1)*pageSize,p*pageSize),s=>s.title);
    const listing=[...onPage].map(([title,states])=>'<section class="story-states">'+(group?'':'<h2>'+esc(title.split("/").map((s,i)=>i?s:storySections[s.toLowerCase()]||s).join(" / "))+'</h2>')+
      states.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+icon("external")+'</a>').join("")+'</section>').join("");
    host.innerHTML=path+'<div class="index-line">'+count+paginate(found.length,p,pageSize,true)+'</div>'+listing+(found.length?'':'<p class="empty">No matching stories.</p>')+paginate(found.length,p);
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
    cancelPendingFrame?.();
    const action=current.view==="asset"?asset(current.id):current.view==="stories"?storyDirectory():current.view==="browse"||current.view==="saved"?directoryView():home();
    Promise.resolve(action).catch(e=>{main.innerHTML='<p role="alert">'+esc(e.message)+'</p>';});
  }
  window.addEventListener("message",event=>{
    if(event.data?.type==="form-archive:study-height"){
      const frame=document.querySelector(".gallery-study>iframe"),height=event.data.height;
      if(frame && frame.contentWindow===event.source && Number.isFinite(height))
        frame.style.setProperty("--study-height",Math.min(720,Math.max(100,height+2))+"px");
      return;
    }
    const sender=[...main.querySelectorAll("#official-preview>iframe,[data-pending-stage]>iframe")].find(frame=>frame.contentWindow===event.source);
    if(!sender)return;
    const wrap=sender.parentElement;
    if(event.data?.type==="form-archive:field-height"){
      const height=event.data.height;
      if(Number.isFinite(height) && height>0){
        sender.dataset.height=Math.min(960,height);
        wrap.style.setProperty("--field-height",sender.dataset.height+"px");
      }
      return;
    }
    if(wrap.hasAttribute("data-pending-stage"))return;
    if(event.data?.type==="form-archive:wide-preview"){
      const frame=wrap.querySelector("iframe");
      const hint=document.getElementById("wide-preview-note");
      if(event.data.wide===true && !hint){
        const note=document.createElement("p");note.id="wide-preview-note";note.className="asset-note";
        note.textContent="Scroll horizontally inside the example to see the full layout.";
        wrap.after(note);frame.setAttribute("aria-describedby",note.id);
      }else if(event.data.wide===false && hint){hint.remove();frame.removeAttribute("aria-describedby");}
      return;
    }
    if(event.data?.type!=="form-archive:remote-media"||document.getElementById("media-note"))return;
    const note=document.createElement("p");note.id="media-note";note.textContent="Some remote images in this example use offline placeholders.";wrap.after(note);
  });
  return {index,canonicalId,navigation,render,libraryRows,browse,turnPage,showCode,setupCode,download};
})();
