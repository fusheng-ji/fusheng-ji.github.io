import {
  initHeroBioDisclosure,
  initInitialScrollPosition,
  initMobileNavbar,
  initNewsArchiveDisclosure,
  initSmoothScroll,
  loadStylesheet,
} from "./modules/core.js";
import { initDesktopGlass } from "./modules/desktop-glass.js";
import { initMedia } from "./modules/media.js";

const GALLERY_HASHES = new Set(["#gallery", "#blender-gallery", "#threejs-arts"]);
const desktopQuery = window.matchMedia("(min-width: 901px)");
let galleryPromise;
let blogPromise;

function onceNear(element, rootMargin, task) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    task();
  }, { rootMargin, threshold: 0.01 });
  observer.observe(element);
}

function loadGallery(section) {
  if (galleryPromise || !desktopQuery.matches) return;
  galleryPromise = Promise.all([
    loadStylesheet(section.dataset.galleryStylesheet),
    import("./modules/gallery.js"),
  ])
    .then(([, { initGalleryTabs }]) => {
      section.removeAttribute("data-gallery-pending");
      initGalleryTabs();
      if (GALLERY_HASHES.has(window.location.hash)) {
        window.dispatchEvent(new window.HashChangeEvent("hashchange"));
      }
    })
    .catch((error) => {
      galleryPromise = null;
      console.warn("Unable to load gallery enhancements:", error);
    });
}

function observeGallery() {
  const section = document.querySelector(".gallery-section");
  if (!section || !desktopQuery.matches) return;
  if (GALLERY_HASHES.has(window.location.hash)) loadGallery(section);
  else onceNear(section, "1000px 0px", () => loadGallery(section));
}

function loadBlog() {
  if (blogPromise) return;
  blogPromise = import("./modules/blog.js")
    .then(({ loadBlogCards }) => loadBlogCards())
    .catch((error) => {
      blogPromise = null;
      console.warn("Unable to load blog cards:", error);
    });
}

function observeBlog() {
  const list = document.getElementById("blog-list");
  if (!list) return;
  if (window.location.hash === "#blog") loadBlog();
  else onceNear(list, "800px 0px", loadBlog);
}

// Module scripts run after the document is parsed, so the page is ready here.
initInitialScrollPosition();
initMedia();
initMobileNavbar();
initHeroBioDisclosure();
initNewsArchiveDisclosure();
initSmoothScroll();
initDesktopGlass();
observeBlog();
observeGallery();
desktopQuery.addEventListener("change", observeGallery);
