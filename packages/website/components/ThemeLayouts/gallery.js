// The viewer and the offline preview share this controller. Native scroll snap
// handles touch, trackpads and navigation before the script loads.
function mountGallery(root) {
  const stage = root.querySelector(".photo-stage");
  if (!stage) return;
  const win = root.ownerDocument.defaultView;
  const strip = stage.querySelector(".photo-strip");
  const tools = stage.querySelector(".photo-tools");
  const output = tools.querySelector("output");
  const dialog = stage.querySelector("dialog");
  const full = dialog.querySelector("img");
  const expand = stage.querySelector(".photo-expand");
  const controller = new win.AbortController();
  const options = { signal: controller.signal };
  const photos = [...strip.querySelectorAll("figure")];
  let available = photos;
  let position = 0;
  let drag;

  function update() {
    position = Math.min(available.length - 1, Math.max(0, Math.round(strip.scrollLeft / (strip.clientWidth || 1))));
    const label = [position + 1, available.length].map(n => String(n).padStart(2, "0")).join(" / ");
    if (output.textContent !== label) output.textContent = label;
    if (dialog.open && available[position]) {
      full.src = available[position].querySelector("img").src;
      full.alt = available[position].querySelector("a").textContent.replace(/↗$/, "");
    }
  }

  function refresh() {
    const current = available[position];
    available = photos.filter(figure => !figure.hidden);
    tools.hidden = available.length < 2;
    strip.tabIndex = tools.hidden ? -1 : 0;
    stage.hidden = !available.length;
    if (stage.hidden && dialog.open) dialog.close();
    const i = available.indexOf(current);
    if (i >= 0) strip.scrollTo({ left: strip.clientWidth * i, behavior: "instant" });
    update();
  }

  function go(step) {
    const count = available.length;
    if (count < 2) return;
    const to = (position + step + count) % count;
    const smooth = !dialog.open && !win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollTo({ left: strip.clientWidth * to, behavior: smooth && Math.abs(position - to) === 1 ? "smooth" : "instant" });
    if (dialog.open) update();
  }

  for (const figure of photos) {
    const img = figure.querySelector("img");
    figure.hidden = img.complete && !img.naturalWidth;
    img.addEventListener("error", () => { figure.hidden = true; refresh(); }, options);
    img.addEventListener("load", () => {
      figure.toggleAttribute("data-portrait", img.naturalHeight > img.naturalWidth);
    }, options);
    if (img.complete) figure.toggleAttribute("data-portrait", img.naturalHeight > img.naturalWidth);
  }
  strip.addEventListener("scroll", update, { ...options, passive: true });
  tools.querySelectorAll("button").forEach(b => b.addEventListener("click", () => go(+b.dataset.by), options));
  stage.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    if (event.target.closest("figcaption")) strip.focus({ preventScroll: true });
    go(event.key === "ArrowRight" ? 1 : -1);
  }, options);

  // A mouse can pull an image without turning caption links into drag handles.
  strip.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" || event.button || tools.hidden || event.target.closest("a")) return;
    event.preventDefault();
    strip.focus({ preventScroll: true });
    strip.setPointerCapture(event.pointerId);
    drag = { start: event.clientX, left: strip.scrollLeft, index: position, id: event.pointerId };
    strip.setAttribute("data-drag", "");
  }, options);
  strip.addEventListener("pointermove", e => {
    if (drag?.id === e.pointerId) strip.scrollLeft = drag.left + drag.start - e.clientX;
  }, options);
  function end(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.start - event.clientX;
    const step = event.type === "pointerup" && Math.abs(dx) > 32 ? Math.sign(dx) : 0;
    position = drag.index;
    drag = undefined;
    strip.removeAttribute("data-drag");
    go(step);
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) strip.addEventListener(name, end, options);

  expand.addEventListener("click", () => { dialog.showModal(); update(); }, options);
  dialog.addEventListener("click", () => dialog.close(), options);
  dialog.addEventListener("close", () => full.removeAttribute("src"), options);
  refresh();
  stage.setAttribute("data-ready", "");
  return () => {
    controller.abort();
    if (dialog.open) dialog.close();
  };
}

module.exports = { mountGallery };
