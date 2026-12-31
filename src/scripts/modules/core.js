const DESKTOP_QUERY = "(min-width: 901px)";

export function toArray(list) {
  return Array.from(list || []);
}

export function addClass(element, className) {
  element?.classList.add(className);
}

export function removeClass(element, className) {
  element?.classList.remove(className);
}

export function toggleClass(element, className, enabled) {
  element?.classList.toggle(className, Boolean(enabled));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function loadStylesheet(href) {
  if (!href) return Promise.resolve();

  let link = toArray(document.querySelectorAll("link[data-deferred-stylesheet]"))
    .find((item) => item.dataset.deferredStylesheet === href);
  if (link?.sheet) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const isNew = !link;
    if (isNew) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.deferredStylesheet = href;
    }
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", reject, { once: true });
    if (isNew) document.head.appendChild(link);
  });
}

export function initInitialScrollPosition() {
  window.history.scrollRestoration = "manual";

  function scrollToTopIfNoHash() {
    if (!window.location.hash) window.scrollTo(0, 0);
  }

  scrollToTopIfNoHash();
  window.addEventListener("pageshow", scrollToTopIfNoHash);
  window.addEventListener("load", () => requestAnimationFrame(scrollToTopIfNoHash));
}

export function initMobileNavbar() {
  const navbar = document.querySelector(".navbar");
  const toggle = document.querySelector(".navbar-toggle");
  const navLinks = document.getElementById("site-nav");
  if (!navbar || !toggle || !navLinks) return;

  function setOpen(isOpen) {
    toggleClass(navbar, "is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
  }

  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!navbar.classList.contains("is-open"));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (navbar.classList.contains("is-open") && !navbar.contains(event.target)) setOpen(false);
  });

  window.matchMedia(DESKTOP_QUERY).addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

// An inline script beside each disclosure sets the first state before it is painted.
function collapseBelow(disclosure, query) {
  if (!disclosure) return;
  const narrow = window.matchMedia(query);
  const sync = () => {
    disclosure.open = !narrow.matches;
  };
  sync();
  narrow.addEventListener("change", sync);
}

export function initHeroBioDisclosure() {
  collapseBelow(document.querySelector(".hero-bio-more"), "(max-width: 768px)");
}

export function initNewsArchiveDisclosure() {
  collapseBelow(document.getElementById("old_news"), "(max-width: 900px)");
}

export function scrollElementIntoView(element, immediate) {
  element?.scrollIntoView({
    behavior: immediate || prefersReducedMotion() ? "auto" : "smooth",
    block: "nearest",
    inline: "center",
  });
}

export function initSmoothScroll() {
  function getOffset() {
    const nav = document.querySelector(".navbar");
    if (!nav) return 12;

    const navRect = nav.getBoundingClientRect();
    return Math.max(0, navRect.top) + navRect.height + 16;
  }

  function getTarget(hash) {
    try {
      return hash ? document.querySelector(hash) : null;
    } catch {
      return null; // The hash is not a valid selector.
    }
  }

  // The gallery's media can still change the layout after the first scroll.
  function stabilizeGalleryScroll(hash) {
    if (!["#gallery", "#blender-gallery", "#threejs-arts"].includes(hash)) return;

    let remainingCorrections = 4;

    function correctAfterMediaLayout() {
      const target = getTarget(hash);
      if (!target) return;

      const targetOffset = target.getBoundingClientRect().top - getOffset();
      if (Math.abs(targetOffset) > 2) window.scrollTo(0, window.scrollY + targetOffset);

      remainingCorrections -= 1;
      if (remainingCorrections > 0) window.setTimeout(correctAfterMediaLayout, 300);
    }

    window.setTimeout(correctAfterMediaLayout, 700);
  }

  function scrollToHash(hash, replaceState) {
    if (!hash || hash === "#") return;

    const target = getTarget(hash);
    if (!target) return;

    const top = target.getBoundingClientRect().top + window.scrollY - getOffset();
    if (prefersReducedMotion()) window.scrollTo(0, top);
    else window.scrollTo({ top, behavior: "smooth" });

    stabilizeGalleryScroll(hash);
    if (replaceState) window.history.replaceState(null, "", hash);
  }

  document.querySelectorAll('.navbar a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (hash.length <= 1) return;

      event.preventDefault();
      scrollToHash(hash, false);
    });
  });

  if (window.location.hash) {
    window.setTimeout(() => scrollToHash(window.location.hash, true), 0);
  }

  window.addEventListener("hashchange", () => scrollToHash(window.location.hash, false));
}
