// Coordinate embedded previews with the surrounding gallery.
(() => {
  if(parent===window)return;
  const params=new URLSearchParams(location.hash.slice(1));
  if(params.get("compact")==="1"){
    // A library selecting its first result must not scroll the entire gallery
    // down to a read-only thumbnail. The interactive detail keeps native scrolling.
    document.body.inert=true;
    Element.prototype.scrollIntoView=()=>{};
    return;
  }
  const demo=document.getElementById("demo");
  const layout=params.get("layout");
  // Selecting a filter replaces a short result list with a taller anchored editor.
  const editorSpace=params.has("filter-editor")?210:60;
  if(layout)demo.dataset.layout=layout;
  if(["field","control","suggestions","chart"].includes(layout)){
    let lastHeight, pending;
    function measure(){
      pending=0;
      let height=demo.offsetHeight;
      if(layout==="field" || layout==="suggestions"){
        const field=demo.querySelector('[role="combobox"]');
        const dialog=document.querySelector('[role="dialog"]');
        const list=document.querySelector('[role="listbox"]');
        if(dialog && !field)height=Math.max(height,Math.min(520,dialog.scrollHeight+80),320);
        else if(field && ((field.getAttribute("aria-expanded")==="true" && !field.closest('[role="dialog"]')) || (dialog && layout==="suggestions"))){
          const popup=dialog || list;
          const content=popup ? Math.min(410,Math.max(editorSpace,popup.scrollHeight)) : Math.max(editorSpace,160);
          height=Math.max(height,field.getBoundingClientRect().bottom+content+30);
        }else if(dialog)height=Math.max(height,Math.min(520,dialog.scrollHeight+80),320);
      }
      height=Math.ceil(height);
      if(lastHeight!==height){lastHeight=height;parent.postMessage({type:"form-archive:field-height",height},"*");}
    }
    const queue=()=>{if(!pending)pending=requestAnimationFrame(measure);};
    new ResizeObserver(queue).observe(demo);
    new MutationObserver(measure).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-expanded"]});
  }
  // The parent can keep the last painted example visible while this one loads.
  const ready=new MutationObserver(()=>{
    if(!demo.hasChildNodes())return;
    ready.disconnect();
    const loaded=document.readyState==="complete" ? Promise.resolve() : new Promise(resolve=>addEventListener("load",resolve,{once:true}));
    loaded.then(()=>document.fonts.ready).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      parent.postMessage({type:"form-archive:detail-ready"},"*");
    })));
  });
  ready.observe(demo,{childList:true});
  let override;
  window.addEventListener("message",event=>{
    if(event.source!==parent)return;
    if(event.data?.type==="form-archive:replay"){location.reload();return;}
    if(event.data?.type==="form-archive:read-stage" && event.ports[0]){
      event.ports[0].postMessage(getComputedStyle(demo).padding);
      event.ports[0].close();
      return;
    }
    if(event.data?.type!=="form-archive:preview-css" || typeof event.data.css!=="string")return;
    if(!event.data.css){override?.remove();override=null;return;}
    if(!override)override=document.createElement("style");
    override.textContent=event.data.css;
    document.head.append(override);
  });
  // Keep the author's dialog and its transitions. The linked video plays at the publisher.
  if(new URLSearchParams(location.hash.slice(1)).has("external-video")){
    new MutationObserver(()=>{
      for(const frame of document.querySelectorAll('iframe[src^="https://www.youtube.com/embed/"]')){
        if(frame.hidden)continue;
        const caption=document.createElement("p");
        caption.className="hosted-video";caption.textContent="Video hosted on YouTube";
        frame.hidden=true;frame.after(caption);
      }
    }).observe(document.body,{childList:true,subtree:true});
  }
  let previous;
  function reportWidth() {
    const root=document.documentElement;
    const wide=root.scrollWidth>root.clientWidth+2;
    if(wide===previous)return;
    previous=wide;
    parent.postMessage({type:"form-archive:wide-preview",wide},"*");
  }
  const size=new ResizeObserver(reportWidth);
  size.observe(demo);
  const children=new MutationObserver(()=>{
    for(const child of demo.children)size.observe(child);
    reportWidth();
  });
  children.observe(demo,{childList:true});
  document.fonts.ready.then(reportWidth);
  window.addEventListener("resize",reportWidth);
})();
