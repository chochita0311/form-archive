"use strict";
const FAComponentGallery=(()=>{
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const visible=new Set();
  let preference;
  const playing=()=>preference ?? !reduced.matches;
  const isDark=()=>document.documentElement.dataset.theme==="dark";

  function paint(stage){
    const on=visible.has(stage) && playing() && !document.hidden;
    const poster=stage.querySelector(".specimen-still");
    const alternate=stage.querySelector(".specimen-next");
    for(const image of [poster,alternate]){
      if(!image)continue;
      const src=(isDark() && image.dataset.dark) || image.dataset.light;
      if(src && image.getAttribute("src")!==src)image.src=src;
    }
    stage.toggleAttribute("data-playing",on);
    let frame=stage.querySelector("iframe");
    if(!on || alternate){
      frame?.remove();
      return;
    }
    if(frame)return;
    frame=document.createElement("iframe");
    frame.tabIndex=-1;
    frame.setAttribute("aria-hidden","true");
    frame.setAttribute("sandbox","allow-scripts allow-same-origin");
    const url=new URL(stage.dataset.demo,document.baseURI);
    if(stage.dataset.themeable==="true"){
      const args=new URLSearchParams(url.hash.slice(1));args.set("dark",isDark()?"1":"0");url.hash=args;
      frame.setAttribute("data-appearance","");
    }
    frame.src=url.href;
    stage.append(frame);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.target.isConnected)continue;
      if(entry.isIntersecting)visible.add(entry.target);
      else visible.delete(entry.target);
      paint(entry.target);
    }
  });
  function refresh(){
    const button=document.querySelector("#gallery-motion");
    if(button){
      button.setAttribute("aria-pressed",String(playing()));
      button.textContent=playing()?"Pause previews":"Play previews";
    }
    document.querySelectorAll("[data-demo]").forEach(paint);
  }
  function reset(){observer.disconnect();visible.clear();}
  function observe(){
    reset();
    const button=document.querySelector("#gallery-motion");
    if(button)button.onclick=()=>{preference=!playing();refresh();};
    document.querySelectorAll("[data-demo]").forEach(stage=>observer.observe(stage));refresh();
  }
  reduced.addEventListener("change",()=>{preference=undefined;refresh();});
  document.addEventListener("form-archive:appearance",refresh);
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("message",event=>{
    if(event.data?.type!=="form-archive:specimen-ready")return;
    for(const stage of visible){
      const frame=stage.querySelector("iframe");
      if(frame && frame.contentWindow===event.source){frame.dataset.ready="";break;}
    }
  });
  return {reset,observe,playing};
})();
