// Bind in <head> so even a long, partially downloaded post has a working menu.
// NavBarMobile adopts any open dialog and removes these listeners on hydration.
export const EARLY_NAVIGATION = `(function(){
  var selector = 'button[aria-controls="nav-mobile"]';
  var desktop = matchMedia("(min-width: 1024px)");
  function sync() {
    var button = document.querySelector(selector);
    var panel = document.getElementById("nav-mobile");
    if (button && panel) button.setAttribute("aria-expanded", String(panel.open));
  }
  function close() {
    var panel = document.getElementById("nav-mobile");
    if (panel && panel.open) panel.close();
    sync();
  }
  function click(event) {
    var panel = document.getElementById("nav-mobile");
    if (!panel || !panel.showModal || desktop.matches) return;
    if (event.target.closest(selector) && !panel.open) {
      event.stopPropagation();
      panel.showModal();
      sync();
    } else if (panel.open && panel.contains(event.target)) {
      if (event.target.closest(".vb-drawer-close, a[href]")) close();
      else if (event.target === panel) {
        var box = panel.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX >= box.right) close();
      }
    }
  }
  document.addEventListener("click", click, true);
  document.addEventListener("close", sync, true);
  desktop.addEventListener("change", close);
  document.addEventListener("vanblog:nav-ready", function(){
    document.removeEventListener("click", click, true);
    document.removeEventListener("close", sync, true);
    desktop.removeEventListener("change", close);
    sync();
  }, { once: true });
})();`;
