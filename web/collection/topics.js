"use strict";
const FATopics=(()=>{
  const {routes,labels}=window.FAIndex.topics;
  const families={component:"Components",guide:"Guides and stacks",icon:"Icons"};
  const names={"nuxt-ui":"Nuxt UI",nextjs:"Next.js",nuxtjs:"Nuxt",shadcn:"shadcn/ui",threejs:"Three.js",javafx:"JavaFX",swiftui:"SwiftUI",winui:"WinUI",wpf:"WPF",uwp:"UWP",uno:"Uno Platform","html-tailwind":"HTML & Tailwind CSS","react-native":"React Native","jetpack-compose":"Jetpack Compose"};
  const pretty=value=>names[value]||value.charAt(0).toUpperCase()+value.slice(1);
  const count=n=>n.toLocaleString("en-US");
  function href(family,topic,sub){
    const q=new URLSearchParams(current.params);q.delete("page");q.delete("sub");
    if(topic)q.set("topic",topic);else q.delete("topic");
    if(sub)q.set("sub",sub);
    if(!topic){q.delete("display");if(q.size)q.set("display","topics");}
    else if(q.get("display")==="topics")q.delete("display");
    return "#/browse/"+family+(q.size?"?"+q:"");
  }
  function isIndex(family){return Object.hasOwn(routes, family);}
  function intro(family){
    return {
      component:"Related implementations and examples share a component page.",
      icon:"Browse shapes by subject, then compare their weights and sources.",
      guide:"Read the guides here, or take a skill or lint rule into a project.",
      loader:"Compare loading animations, then adjust their size and timing.",
      font:"Inspect individual typefaces and see how they work in pairs.",
      style:"Explore the color, type, and texture of different visual styles.",
      block:"Explore reusable page sections and full templates.",
      hook:"Find reusable behavior for input, animation, and browser events.",
      product:"Look up interface guidance for a particular kind of product.",
      layout:"Compare how landing pages order their sections.",
      chart:"Find a visual form for comparisons, distributions, and change over time.",
      motion:"Explore timing, easing, and transitions in interaction.",
      reference:"Find original examples, directories, and design tools."
    }[family];
  }
  function model(family,rows){
    const p=current.params,topic=p.get("topic"),sub=p.get("sub");
    const overview=!topic&&(p.get("display")==="topics" || !["from","q","group","kind","display","page"].some(k=>p.get(k)));
    const chosen=routes[family]?.includes(topic)?topic:"";
    const base=chosen?rows.filter(r=>r.topic===chosen):rows;
    const subCounts=new Map();
    for(const r of base){const value=r.subtopic;if(value)subCounts.set(value,(subCounts.get(value)||0)+1);}
    const directory=overview || Boolean(chosen && !sub && family==="guide" && subCounts.size>1 && !p.get("q") && !p.get("page") && !p.get("display"));
    return {overview:directory,topic:chosen,sub,subs:subCounts,rows:sub?(sub==="all"?base:base.filter(r=>r.subtopic===sub)):base};
  }
  function samples(rows,max){
    if(rows.length<=max)return rows;
    return Array.from({length:max},(_,i)=>rows[Math.floor(i*rows.length/max)]);
  }
  const componentExamples={
    inputs:["Checkbox","Date Picker","Slider"],navigation:["Breadcrumbs","Command Palette","Tabs"],conversations:["Chat Composer","Prompt Input","Tool Calls"],
    overlays:["Dialog","Drawer","Popover"],feedback:["Progress Bar","Skeleton","Toast"],actions:["Button","Icon Button","Toggle Group"],
    structure:["Accordion","Grid","Resizable"],data:["Data Table","File Tree","Timeline"],type:["Code Block","Markdown","Typography"],
    media:["Avatar","Carousel","Card"],surfaces:["Dot Pattern","Noise Texture","Spotlight"],motion:["Blur Fade","Confetti","Smooth Cursor"]
  };
  function topicRow(family,id,records,parent){
    const isSub=Boolean(parent),name=isSub?pretty(id):labels[id].title,info=isSub?"":labels[id].description;
    const examples=samples(records,3);
    const icons=!isSub && family==="icon"?examples.filter(r=>r.glyphPath).map(r=>'<img alt="" src="library/'+esc(r.glyphPath)+'">').join(""):"";
    const concrete=componentExamples[id]?.filter(title=>records.some(r=>r.title===title)).join(", ");
    const note=icons?"":concrete||info||examples.slice(0,2).map(r=>r.title).join(" · ");
    return '<a class="topic-row" href="'+esc(href(family,parent||id,parent?id:""))+'"><span class="topic-name"><strong>'+esc(name)+'</strong>'+(note?'<small>'+esc(note)+'</small>':"")+'</span>'+(icons?'<span class="topic-icons">'+icons+'</span>':"")+'<span class="topic-number">'+count(records.length)+'</span></a>';
  }
  function path(family,m){
    if(!m.topic) return '<nav class="topic-path" aria-label="Collection path"><a href="'+href(family)+'">Browse topics</a></nav>';
    return '<nav class="topic-path" aria-label="Collection path"><a href="'+href(family)+'">'+esc(families[family])+'</a><span aria-hidden="true"> / </span>'+(m.sub?'<a href="'+href(family,m.topic)+'">'+esc(labels[m.topic].title)+'</a><span aria-hidden="true"> / </span><strong>'+esc(m.sub==="all"?"All entries":pretty(m.sub))+'</strong>':'<strong>'+esc(labels[m.topic].title)+'</strong>')+'</nav>';
  }
  function directory(family,m,componentTile){
    const rows=m.rows, nested=Boolean(m.topic);
    const topics=nested?[...m.subs.keys()].sort((a,b)=>pretty(a).localeCompare(pretty(b),"en")):routes[family];
    const noun=family==="icon"?"entries":family==="guide"?"entries":"components";
    const title=nested?labels[m.topic].title:(family==="icon"?"Subjects":family==="component"?"Component families":"Guide collections");
    const all=href(family,nested?m.topic:"all",nested?"all":"");
    const members=new Map();
    for(const row of rows){
      const key=nested?row.subtopic:row.topic;
      if(!members.has(key))members.set(key,[]);
      members.get(key).push(row);
    }
    const listing=topics.filter(key=>members.has(key)).map(key=>topicRow(family,key,members.get(key),m.topic)).join("");
    let demos="";
    if(family==="component"&&!nested){
      const picks=["component-accordion","component-slider","component-dialog"].map(id=>rows.find(r=>r.id===id)).filter(Boolean);
      if(picks.length)demos='<section class="topic-examples"><div class="topic-line"><h2>Component previews</h2><button type="button" id="gallery-motion" aria-label="Animate component previews"></button></div><div class="asset-grid component-grid">'+picks.map(componentTile).join("")+'</div></section>';
    }
    return '<section class="topic-directory">'+(nested?path(family,m):"")+'<div class="topic-line"><h2>'+title+'</h2><a class="topic-all" href="'+esc(all)+'">All '+count(rows.length)+' '+noun+'</a></div><div class="topic-grid">'+listing+'</div></section>'+demos;
  }
  function guideRow(row,url,bookmark){
    const title=labels[row.topic].title;
    const status=row.deprecated?'<em class="guide-status">Deprecated guidance</em>':"";
    return '<article class="reading-row"><a href="'+esc(url)+'"><strong>'+esc(row.title)+'</strong>'+status+'<span>'+esc(row.summary || "")+'</span></a><small>'+esc(row.subtopic?pretty(row.subtopic):title)+'</small>'+bookmark+'</article>';
  }
  const iconNotes={
    "uupm-icon-icon-context-accessibility":"Accessible icon use",
    "uupm-icon-academia-icon-system":"Academic interfaces",
    "uupm-icon-bold-typography-icon-system":"Bold typography",
    "uupm-icon-cyberpunk-icon-system":"Cyberpunk interfaces",
    "uupm-icon-web3-bitcoin-icon-system":"Bitcoin interfaces"
  };
  function iconTile(row,url,bookmark){
    const src=row.glyphPath;
    if(!src)return '<article class="icon-cell icon-note"><a href="'+esc(url)+'"><strong>'+esc(iconNotes[row.id]||row.title)+'</strong><small>Usage guide</small></a>'+bookmark+'</article>';
    return '<article class="icon-cell"><a href="'+esc(url)+'"><img alt="" loading="lazy" src="library/'+esc(src)+'"><strong>'+esc(row.title)+'</strong><small>'+esc(row.providers[0]==="radix-icons"?"Radix":"Phosphor")+'</small></a>'+bookmark+'</article>';
  }
  return {isIndex,model,directory,path,intro,guideRow,iconTile,families,root:family=>href(family),subtopicName:pretty};
})();
