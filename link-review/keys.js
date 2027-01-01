if (parent !== window) {
  addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || !/^[0-6]$/.test(event.key)) return;
    if (event.composedPath()[0].closest?.("input,textarea,select,[contenteditable]:not([contenteditable=false])")) return;
    parent.postMessage({ link: "key", key: event.key }, "*");
  });
}
