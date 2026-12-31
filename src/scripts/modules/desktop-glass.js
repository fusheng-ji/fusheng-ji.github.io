import { loadStylesheet } from "./core.js";

const desktopQuery = window.matchMedia("(min-width: 901px)");
let glassPromise;

function scheduleAfterPaint(task) {
  requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => task(), { timeout: 120 });
    } else {
      setTimeout(task, 0);
    }
  });
}

function loadDesktopGlass() {
  if (!desktopQuery.matches || glassPromise) return;
  glassPromise = Promise.all([
    loadStylesheet(document.body.dataset.desktopStylesheet),
    import("./glass-nav.js"),
  ])
    .then(([, { initSiteGlassNav }]) => scheduleAfterPaint(initSiteGlassNav))
    .catch((error) => {
      glassPromise = null;
      console.warn("Unable to load desktop navigation effects:", error);
    });
}

// The glass navigation loads only on desktop widths, now or after a resize.
export function initDesktopGlass() {
  loadDesktopGlass();
  desktopQuery.addEventListener("change", loadDesktopGlass);
}
