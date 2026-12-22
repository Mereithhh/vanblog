// Shared by the reader and the offline preview. Keep independent of the parent window.
function mountMotion(root) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const stage = root.querySelector(".motion-stage");
  if (!stage) return;
  const rows = [...root.querySelectorAll("article.journal-entry")];
  const selectors = [...root.querySelectorAll("[data-select]")];
  const prints = [...stage.querySelectorAll(".motion-print")];
  const stars = [...stage.querySelectorAll(".atlas-point")];
  const station = stage.querySelector(".metro-line input");
  const envelope = stage.querySelector(".mail-index");
  const excerpt = stage.querySelector(".motion-excerpt");
  const caption = stage.querySelector(".motion-title");
  const counter = stage.querySelector("output");
  const toggle = stage.querySelector("[data-toggle-motion]");
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const total = rows.length;
  const events = new win.AbortController();
  const options = { signal: events.signal };
  let index = 0;
  let paused = false;
  let visible = true;
  let drag;
  let suppressClick = false;

  for (const label of stage.querySelectorAll("[data-subject]")) {
    const button = label.closest("button");
    label.textContent = rows[button.dataset.select].querySelector("h2 a").textContent;
    button.title = label.textContent;
  }

  function visibility() {
    root.toggleAttribute("data-still", media.matches || root.hasAttribute("data-static") || paused);
    root.toggleAttribute("data-away", !visible || doc.hidden);
    toggle.hidden = media.matches || root.hasAttribute("data-static");
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute("aria-label", paused ? toggle.dataset.resume : toggle.dataset.pause);
    toggle.title = toggle.getAttribute("aria-label");
  }

  function fan(offset = 0) {
    prints.forEach((print, i) => {
      let distance = i - index;
      if (total > 2 && Math.abs(distance) > total / 2) distance -= Math.sign(distance) * total;
      const depth = Math.abs(distance);
      print.style.setProperty("--d", distance + offset);
      print.style.setProperty("--z", Math.abs(distance + offset));
      print.style.zIndex = String(total - depth);
      print.tabIndex = depth ? -1 : 0;
      print.hidden = depth > 3;
    });
  }

  function select(next) {
    const before = index;
    // A fast reverse spin can skip more tracks than there are posts on a page.
    index = ((next % total) + total) % total;
    const article = rows[index];
    const link = article.querySelector("h2 a");
    root.style.setProperty("--progress", total === 1 ? 0.5 : index / (total - 1));
    root.dataset.index = index;
    if (before !== index) root.dataset.side = root.dataset.side === "1" ? "0" : "1";
    rows.forEach((row, i) => row.toggleAttribute("data-current", i === index));
    selectors.forEach(button => {
      button.disabled = false;
      button.setAttribute("aria-pressed", String(+button.dataset.select === index));
    });
    counter.textContent = article.dataset.number;
    caption.textContent = link.textContent;
    if (link.hasAttribute("href")) caption.setAttribute("href", link.getAttribute("href"));
    if (excerpt) excerpt.textContent = article.querySelector(".journal-copy > p")?.textContent || "";
    if (station) {
      station.disabled = false;
      station.value = index;
      station.setAttribute("aria-valuetext", article.dataset.number + " · " + link.textContent);
    }
    if (envelope && before !== index) {
      const item = envelope.children[index];
      const box = item.getBoundingClientRect();
      const list = envelope.getBoundingClientRect();
      if (box.top < list.top || box.bottom > list.bottom) envelope.scrollTop += box.top - list.top;
      if (box.left < list.left || box.right > list.right) envelope.scrollLeft += box.left - list.left;
    }
    if (stars.length) {
      const group = Math.floor(index / 8);
      stars.forEach((star, i) => { star.hidden = Math.floor(i / 8) !== group; });
      const visibleStars = stars.slice(group * 8, group * 8 + 8);
      stage.querySelector("polyline").setAttribute("points", visibleStars.map(star => star.dataset.point).join(" "));
      stage.style.setProperty("--star-x", stars[index].style.left);
      stage.style.setProperty("--star-y", stars[index].style.top);
    }
    fan();
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button === toggle) {
      paused = !paused;
      visibility();
    } else if (button.dataset.step) select(index + Number(button.dataset.step));
    else if (button.hasAttribute("data-select")) select(+button.dataset.select);
  }, options);
  root.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || total < 2) return;
    const button = event.target.closest("button");
    if (!button || button === toggle) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: total - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    if (button.hasAttribute("data-select")) {
      const active = button.closest("article") ? rows[index].querySelector("[data-select]")
        : (stars[index] || prints[index] || envelope?.children[index]);
      active?.focus();
    }
  }, options);

  if (station) {
    station.addEventListener("input", () => select(station.valueAsNumber), options);
    const city = stage.querySelector(".pixel-city");
    const seek = event => {
      const bounds = city.getBoundingClientRect();
      const fraction = ((event.clientX - bounds.left) / bounds.width - .12) / .76;
      select(Math.round(Math.min(1, Math.max(0, fraction)) * (total - 1)));
    };
    city.addEventListener("pointerdown", event => {
      if (event.button || !event.isPrimary) return;
      city.setPointerCapture(event.pointerId);
      if (event.pointerType === "mouse") seek(event);
    }, options);
    city.addEventListener("pointermove", event => {
      if (city.hasPointerCapture(event.pointerId)) seek(event);
    }, options);
    city.addEventListener("pointerup", event => {
      if (city.hasPointerCapture(event.pointerId)) seek(event);
    }, options);
  }

  const disc = stage.querySelector(".record-disc");
  if (disc && total > 1) {
    let previous, turn = 0;
    const angle = event => {
      const box = disc.getBoundingClientRect();
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
    };
    disc.addEventListener("pointerdown", event => {
      if (event.button || !event.isPrimary) return;
      disc.setPointerCapture(event.pointerId);
      previous = angle(event);
      turn = 0;
    }, options);
    disc.addEventListener("pointermove", event => {
      if (!disc.hasPointerCapture(event.pointerId)) return;
      const current = angle(event);
      // Crossing the negative x axis wraps from π to -π.
      turn += Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
      previous = current;
      const steps = Math.trunc(turn / (Math.PI / 3));
      if (steps) {
        select(index + steps);
        turn -= steps * Math.PI / 3;
      }
      if (!root.hasAttribute("data-still")) disc.style.setProperty("--scratch", turn + "rad");
    }, options);
    disc.addEventListener("lostpointercapture", () => disc.style.removeProperty("--scratch"), options);
  }

  const deck = stage.querySelector(".film-deck");
  if (deck && total > 1) {
    deck.addEventListener("pointerdown", event => {
      if (event.button || !event.isPrimary) return;
      // Prevent a native image/text drag from taking over the pointer inside the preview frame.
      // CSS touch-action keeps vertical scrolling and pinch zoom available.
      event.preventDefault();
      suppressClick = false;
      drag = { id: event.pointerId, x: event.clientX, width: prints[index].offsetWidth };
    }, options);
    deck.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      if (!suppressClick && Math.abs(dx) < 7) return;
      suppressClick = true;
      deck.setPointerCapture(event.pointerId);
      deck.setAttribute("data-dragging", "");
      if (!root.hasAttribute("data-still")) fan(Math.max(-1, Math.min(1, dx / drag.width)));
    }, options);
    function finish(event) {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      drag = undefined;
      deck.removeAttribute("data-dragging");
      if (event.type === "pointerup" && Math.abs(dx) > 30) select(index - Math.sign(dx));
      else fan();
    }
    win.addEventListener("pointerup", finish, options);
    win.addEventListener("pointercancel", finish, options);
    deck.addEventListener("click", event => {
      if (suppressClick && event.detail) event.stopPropagation();
    }, options);
  }

  if (win.IntersectionObserver) {
    const observer = new win.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibility();
    });
    observer.observe(stage);
    events.signal.addEventListener("abort", () => observer.disconnect());
  }
  doc.addEventListener("visibilitychange", visibility, options);
  media.addEventListener("change", visibility, options);
  select(0);
  visibility();
  root.setAttribute("data-ready", "");
  return () => {
    events.abort();
    root.removeAttribute("data-ready");
  };
}

module.exports = { mountMotion };
