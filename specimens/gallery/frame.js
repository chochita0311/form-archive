if (window.parent !== window) {
  window.addEventListener("message", event => {
    if (event.source === window.parent && event.data?.type === "form-archive:appearance") {
      document.documentElement.style.colorScheme = event.data.dark ? "dark" : "light";
    }
  });
  if (!location.hash) {
    const content = document.querySelector("main");
    new ResizeObserver(() => {
      const style = getComputedStyle(document.body);
      const height = content.getBoundingClientRect().height + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      window.parent.postMessage({type: "form-archive:study-height", height: Math.ceil(height)}, "*");
    }).observe(content);
  }
}
