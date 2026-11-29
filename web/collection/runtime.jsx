import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Theme as RadixTheme } from "@radix-ui/themes";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Tooltip } from "radix-ui";
import { Toaster } from "sonner";
import * as loaders from "loading-dev";

class Boundary extends React.Component {
  state = {message:""};
  static getDerivedStateFromError(error){return {message:error.message}}
  render(){return this.state.message ? <p data-preview-error role="status">Could not display this example. {this.state.message}</p> : this.props.children}
}
export function mount(module, settings) {
  const host=document.getElementById("demo");
  const Component=settings.provider==="loading"?loaders[settings.name]:module?.[settings.name];
  if(!Component)throw Error("Could not find the exported component (" + settings.name + ")");
  function Preview() {
    const [props,setProps]=useState(settings.props||{});
    const [dark,setDark]=useState(settings.dark);
    React.useEffect(()=>{
      const appearance=event=>setDark(event.detail.dark);
      document.addEventListener("form-archive:appearance",appearance);
      setDark(document.documentElement.dataset.appearance==="dark");
      function receive(event){if(event.source===parent && event.data?.type==="form-archive:loader"){setProps(event.data.props);document.documentElement.toggleAttribute("data-paused",event.data.paused)}}
      window.addEventListener("message",receive);return ()=>{window.removeEventListener("message",receive);document.removeEventListener("form-archive:appearance",appearance);};
    },[]);
    const demo=<Component {...props}/>;
    return settings.provider==="radix-themes"?<RadixTheme appearance={dark?"dark":"light"}>{demo}</RadixTheme>:settings.provider==="shadcn"?<Tooltip.Provider>{demo}<Toaster/></Tooltip.Provider>:settings.provider==="astryx"?<Theme theme={neutralTheme} mode={dark?"dark":"light"}>{demo}</Theme>:demo;
  }
  const root=createRoot(host);root.render(<Boundary><Preview/></Boundary>);return root;
}
