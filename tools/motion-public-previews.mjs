import {mkdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import {build} from "esbuild";
import {compile} from "svelte/compiler";

// These public editions run with the dependencies pinned by this archive.
// The catalog keeps the selected publisher file even when another edition is displayed.
const supported={
  js:"bounce-easing color-interpolation gestures hover html-content options page-wipe press rotate shared-view-animation stagger-from-edges stagger-grid stagger-random svg-loading-spinner view-animation",
  react:"animate-presence-modes aspect-ratio bounce-easing clerk-card-stack clerk-conditional-field clerk-sign-in clerk-user-button color-interpolation css-spring drag-lock-direction enter-animation exit-animation html-content keyframes-wildcards motion-path reorder-grid rotate scroll-container scroll-track-element-in-viewport shared-layout-animation transition use-animation-frame use-presence-data use-time use-transform variants",
  svelte:"animate animate-view"
};
const candidates=new Set(Object.entries(supported).flatMap(([platform,patterns])=>patterns.split(" ").map(s=>platform+"-"+s)));

export async function buildMotionArticles(root,out,records,articles){
  const css=await readFile(path.join(root,"web/collection/motion-article.css"),"utf8");
  const completed=new Map(),folder=path.join(out,"motion-examples");
  await mkdir(folder,{recursive:true});
  for(const row of records){
    if(!candidates.has(row.id) || !row.publishedFile)continue;
    const source=articles[row.id].files[0], format=row.motionGallery.live.split("/")[3];
    let markup='<div id="mount"></div>', entry;
    if(format==="js"){
      const script=source.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i);
      if(!script)throw Error("Missing script in "+row.url);
      markup=source.replace(script[0],"");
      entry=script[1];
    }else if(format==="react"){
      entry='import {createRoot} from "react-dom/client";import Example from "motion-example";createRoot(document.querySelector("#mount")).render(<Example/>);';
    }else{
      entry='import {mount} from "svelte";import Example from "motion-example";mount(Example,{target:document.querySelector("#mount")});';
    }
    const result=await build({
      stdin:{contents:entry,resolveDir:root,loader:"tsx"}, bundle:true,write:false,jsx:"automatic",minify:true,format:"iife",
      define:{"process.env.NODE_ENV":'"production"'},conditions:["browser"],
      plugins:[{name:"public-example",setup(builder){
        builder.onResolve({filter:/^motion-example$/},()=>({path:row.id,namespace:"article"}));
        builder.onLoad({filter:/.*/,namespace:"article"},()=>({
          contents:format==="svelte"?compile(source,{generate:"client"}).js.code:source,
          loader:"tsx",resolveDir:root
        }));
      }}]
    });
    const file="motion-examples/"+row.id+".html";
    const title=row.title.replaceAll("&","&amp;").replaceAll("<","&lt;");
    const script=result.outputFiles[0].text.replace(/<\/script/gi,"<\\/script");
    await writeFile(path.join(out,file),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Motion</title><style>'+css+'</style><body>'+markup+'<script>'+script+'</script></body></html>');
    row.offlineMotion={file,platform:{js:"JavaScript",react:"React",svelte:"Svelte"}[format],sourceFile:row.publishedFile,owner:row.id};
    completed.set(row.url.replace(/\/examples\/(?:js|react|vue|svelte)-/,"/examples/"),row.offlineMotion);
  }
  for(const row of records){
    if(!row.publishedFile || row.offlineMotion || row.studyFile || row.relatedAsset || row.implementations?.length)continue;
    const counterpart=completed.get(row.url.replace(/\/examples\/(?:js|react|vue|svelte)-/,"/examples/"));
    if(counterpart)row.offlineMotion=counterpart;
  }
}
