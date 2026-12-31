import { addClass, removeClass, toArray } from "./core.js";
import { SiteGlass } from "./glass.js";

var REDUCED_TRANSPARENCY_QUERY = '(prefers-reduced-transparency: reduce)';
var REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
var FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

var DEFAULT_LIGHT_X = 28;
var DEFAULT_LIGHT_Y = 18;

var materialFrame = 0;
var pillFrame = 0;
var scrollFrame = 0;
var resizeTimer = 0;
var materialRect = null;
var cachedAnchors = null;

var materialState = {
  x: DEFAULT_LIGHT_X,
  y: DEFAULT_LIGHT_Y,
  activity: 0,
  targetX: DEFAULT_LIGHT_X,
  targetY: DEFAULT_LIGHT_Y,
  targetActivity: 0,
  scrolled: false
};

var pillState = {
  x: 0,
  y: 0,
  w: 0,
  h: 34,
  vx: 0,
  vw: 0,
  scale: 0.94,
  vScale: 0,
  glareX: 50,
  targetX: 0,
  targetY: 0,
  targetW: 0,
  targetH: 34,
  targetGlareX: 50,
  visible: false,
  lastTime: 0,
  hoveredLink: null,
  focusedLink: null,
  sectionLink: null,
  activeLink: null
};

function mediaMatches(query) {
  return Boolean(window.matchMedia && window.matchMedia(query).matches);
}

function isGlassEnabled() {
  return !mediaMatches(REDUCED_TRANSPARENCY_QUERY);
}

function isReducedMotion() {
  return mediaMatches(REDUCED_MOTION_QUERY);
}

function isMobileViewport() {
  return mediaMatches('(max-width: 900px)');
}

function shouldUseNavbarGlass() {
  return isGlassEnabled() && !isMobileViewport();
}

function shouldUseMaterialMotion() {
  return !mediaMatches(REDUCED_TRANSPARENCY_QUERY) &&
    !isReducedMotion() &&
    mediaMatches(FINE_POINTER_QUERY) &&
    !isMobileViewport();
}

function getNavbar() {
  return document.querySelector('[data-site-glass-nav]');
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function writeMaterialCss(navbar) {
  if (!navbar) return;
  navbar.style.setProperty('--material-x', materialState.x.toFixed(2) + '%');
  navbar.style.setProperty('--material-y', materialState.y.toFixed(2) + '%');
  navbar.style.setProperty('--material-activity', materialState.activity.toFixed(3));
  navbar.setAttribute('data-material-active', materialState.activity > 0.04 ? 'true' : 'false');
  navbar.setAttribute('data-material-scrolled', materialState.scrolled ? 'true' : 'false');
}

function tickMaterial() {
  var navbar = getNavbar();
  materialFrame = 0;
  if (!navbar) return;

  if (!shouldUseMaterialMotion()) {
    materialState.x = materialState.targetX;
    materialState.y = materialState.targetY;
    materialState.activity = materialState.targetActivity;
    writeMaterialCss(navbar);
    return;
  }

  materialState.x += (materialState.targetX - materialState.x) * 0.16;
  materialState.y += (materialState.targetY - materialState.y) * 0.16;
  materialState.activity += (materialState.targetActivity - materialState.activity) * 0.14;

  var settled =
    Math.abs(materialState.targetX - materialState.x) <= 0.06 &&
    Math.abs(materialState.targetY - materialState.y) <= 0.06 &&
    Math.abs(materialState.targetActivity - materialState.activity) <= 0.006;

  if (settled) {
    materialState.x = materialState.targetX;
    materialState.y = materialState.targetY;
    materialState.activity = materialState.targetActivity;
    writeMaterialCss(navbar);
    return;
  }

  writeMaterialCss(navbar);
  materialFrame = window.requestAnimationFrame(tickMaterial);
}

function scheduleMaterialRender(navbar) {
  if (!navbar) return;
  if (!shouldUseMaterialMotion()) {
    if (materialFrame) {
      window.cancelAnimationFrame(materialFrame);
      materialFrame = 0;
    }
    materialState.x = materialState.targetX;
    materialState.y = materialState.targetY;
    materialState.activity = materialState.targetActivity;
    writeMaterialCss(navbar);
    return;
  }
  if (!materialFrame) {
    materialFrame = window.requestAnimationFrame(tickMaterial);
  }
}

function resetMaterialLight(navbar) {
  materialState.targetX = DEFAULT_LIGHT_X;
  materialState.targetY = DEFAULT_LIGHT_Y;
  materialState.targetActivity = 0;
  scheduleMaterialRender(navbar);
}

function updateMaterialFromPointer(navbar, event) {
  if (!shouldUseMaterialMotion()) return;

  materialRect = materialRect || navbar.getBoundingClientRect();
  if (!materialRect.width || !materialRect.height) return;

  materialState.targetX = clamp((event.clientX - materialRect.left) / materialRect.width * 100, 0, 100);
  materialState.targetY = clamp((event.clientY - materialRect.top) / materialRect.height * 100, 0, 100);
  materialState.targetActivity = 1;
  scheduleMaterialRender(navbar);

  if (pillState.hoveredLink && pillState.visible) {
    var linkRect = pillState.hoveredLink.getBoundingClientRect();
    if (linkRect.width > 0) {
      pillState.targetGlareX = clamp((event.clientX - linkRect.left) / linkRect.width * 60 + 20, 22, 78);
      schedulePillTick();
    }
  }
}

function updateMaterialFromFocus(navbar, target) {
  var rect;
  var navRect;

  if (!target || !navbar.contains(target)) return;
  if (!shouldUseMaterialMotion()) {
    resetMaterialLight(navbar);
    return;
  }

  rect = target.getBoundingClientRect();
  navRect = navbar.getBoundingClientRect();
  if (!navRect.width || !navRect.height) return;

  materialState.targetX = clamp((rect.left + rect.width / 2 - navRect.left) / navRect.width * 100, 0, 100);
  materialState.targetY = clamp((rect.top + rect.height / 2 - navRect.top) / navRect.height * 100, 0, 100);
  materialState.targetActivity = 0.72;
  scheduleMaterialRender(navbar);
}

function syncMaterialScroll(navbar) {
  var isScrolled = !isMobileViewport() && window.scrollY > 18;

  if (
    materialState.scrolled === isScrolled &&
    navbar.getAttribute('data-material-scrolled') !== null
  ) {
    return;
  }

  materialState.scrolled = isScrolled;
  writeMaterialCss(navbar);
}

function syncMaterialMode(navbar) {
  var motionEnabled = shouldUseMaterialMotion();

  navbar.setAttribute('data-material-motion', motionEnabled ? 'true' : 'false');
  materialRect = null;

  if (!motionEnabled) {
    materialState.x = DEFAULT_LIGHT_X;
    materialState.y = DEFAULT_LIGHT_Y;
    materialState.activity = 0;
    materialState.targetX = DEFAULT_LIGHT_X;
    materialState.targetY = DEFAULT_LIGHT_Y;
    materialState.targetActivity = 0;
  }

  syncMaterialScroll(navbar);
  writeMaterialCss(navbar);
}

function ensureNavLinkChip(link) {
  var chip = link.querySelector('.nav-link-chip');
  if (chip) return chip;

  chip = document.createElement('span');
  chip.className = 'nav-link-chip';

  while (link.firstChild) {
    chip.appendChild(link.firstChild);
  }

  link.appendChild(chip);
  return chip;
}

function prepareNavLinks(navbar) {
  if (!navbar) return;
  toArray(navbar.querySelectorAll('.navbar-links > a')).forEach(ensureNavLinkChip);
}

function getLinkContainer(navbar) {
  return navbar ? navbar.querySelector('.navbar-links') : null;
}

function ensureLiquidPill(navbar) {
  var container = getLinkContainer(navbar);
  if (!container) return null;

  var pill = container.querySelector(':scope > .nav-liquid-pill');
  if (!pill) {
    pill = document.createElement('span');
    pill.className = 'nav-liquid-pill';
    pill.setAttribute('aria-hidden', 'true');
    container.insertBefore(pill, container.firstChild);
  }
  return pill;
}

function removeLiquidPill(navbar) {
  if (pillFrame) {
    window.cancelAnimationFrame(pillFrame);
    pillFrame = 0;
  }
  pillState.visible = false;
  pillState.hoveredLink = null;
  pillState.focusedLink = null;
  pillState.sectionLink = null;
  setActiveLinkClass(navbar, null);

  var container = getLinkContainer(navbar);
  if (!container) return;
  var pill = container.querySelector(':scope > .nav-liquid-pill');
  if (pill && pill.parentNode) {
    pill.parentNode.removeChild(pill);
  }
}

function setActiveLinkClass(navbar, nextLink) {
  if (pillState.activeLink === nextLink) return;
  if (pillState.activeLink) {
    removeClass(pillState.activeLink, 'is-nav-glass-active');
    var prevChip = pillState.activeLink.querySelector('.nav-link-chip');
    if (prevChip) removeClass(prevChip, 'is-nav-glass-active');
  }
  pillState.activeLink = nextLink;
  if (nextLink) {
    addClass(nextLink, 'is-nav-glass-active');
    var nextChip = nextLink.querySelector('.nav-link-chip');
    if (nextChip) addClass(nextChip, 'is-nav-glass-active');
  }
}

function writePillCss(pill) {
  if (!pill) return;

  var speed = Math.min(1, Math.abs(pillState.vx) / 880);
  var stretchX = pillState.scale * (1 + speed * 0.068);
  var stretchY = pillState.scale * (1 - speed * 0.035);

  pill.style.setProperty('--pill-x', pillState.x.toFixed(2) + 'px');
  pill.style.setProperty('--pill-y', pillState.y.toFixed(2) + 'px');
  pill.style.setProperty('--pill-w', pillState.w.toFixed(2) + 'px');
  pill.style.setProperty('--pill-h', pillState.h.toFixed(2) + 'px');
  pill.style.setProperty('--pill-sx', stretchX.toFixed(4));
  pill.style.setProperty('--pill-sy', stretchY.toFixed(4));
  pill.style.setProperty('--pill-glare-x', pillState.glareX.toFixed(1) + '%');
  pill.style.setProperty('--pill-opacity', pillState.visible ? '1' : '0');
  pill.setAttribute('data-pill-visible', pillState.visible ? 'true' : 'false');
}

function measureLinkTarget(navbar, link) {
  var container = getLinkContainer(navbar);
  if (!container || !link) return null;

  var chip = ensureNavLinkChip(link);
  var containerRect = container.getBoundingClientRect();
  var chipRect = chip.getBoundingClientRect();
  if (!chipRect.width || !chipRect.height) return null;

  return {
    x: chipRect.left - containerRect.left,
    y: chipRect.top - containerRect.top,
    w: chipRect.width,
    h: chipRect.height
  };
}

function tickPill(now) {
  pillFrame = 0;
  var navbar = getNavbar();
  if (!navbar || !shouldUseNavbarGlass()) return;

  var pill = ensureLiquidPill(navbar);
  if (!pill) return;

  if (isReducedMotion()) {
    pillState.x = pillState.targetX;
    pillState.y = pillState.targetY;
    pillState.w = pillState.targetW;
    pillState.h = pillState.targetH;
    pillState.vx = 0;
    pillState.vw = 0;
    pillState.scale = pillState.visible ? 1 : 0.94;
    pillState.vScale = 0;
    pillState.glareX = pillState.targetGlareX;
    writePillCss(pill);
    return;
  }

  var dt = pillState.lastTime ? Math.min(0.032, Math.max(0.004, (now - pillState.lastTime) / 1000)) : 0.016;
  pillState.lastTime = now;

  var targetScale = pillState.visible ? 1 : 0.94;

  var ax = (pillState.targetX - pillState.x) * 340 - pillState.vx * 28;
  pillState.vx += ax * dt;
  pillState.x += pillState.vx * dt;

  pillState.y += (pillState.targetY - pillState.y) * Math.min(1, dt * 18);

  var aw = (pillState.targetW - pillState.w) * 380 - pillState.vw * 30;
  pillState.vw += aw * dt;
  pillState.w += pillState.vw * dt;

  pillState.h += (pillState.targetH - pillState.h) * Math.min(1, dt * 18);

  var aScale = (targetScale - pillState.scale) * 320 - pillState.vScale * 26;
  pillState.vScale += aScale * dt;
  pillState.scale += pillState.vScale * dt;

  pillState.glareX += (pillState.targetGlareX - pillState.glareX) * Math.min(1, dt * 12);

  var settled =
    Math.abs(pillState.targetX - pillState.x) <= 0.12 &&
    Math.abs(pillState.targetW - pillState.w) <= 0.12 &&
    Math.abs(pillState.vx) <= 1.2 &&
    Math.abs(pillState.vw) <= 1.2 &&
    Math.abs(targetScale - pillState.scale) <= 0.003 &&
    Math.abs(pillState.targetGlareX - pillState.glareX) <= 0.25;

  if (settled) {
    pillState.x = pillState.targetX;
    pillState.y = pillState.targetY;
    pillState.w = pillState.targetW;
    pillState.h = pillState.targetH;
    pillState.vx = 0;
    pillState.vw = 0;
    pillState.scale = targetScale;
    pillState.vScale = 0;
    pillState.glareX = pillState.targetGlareX;
    pillState.lastTime = 0;
    writePillCss(pill);
    return;
  }

  writePillCss(pill);
  pillFrame = window.requestAnimationFrame(tickPill);
}

function schedulePillTick() {
  if (isReducedMotion()) {
    tickPill(performance.now());
    return;
  }
  if (!pillFrame) {
    pillState.lastTime = 0;
    pillFrame = window.requestAnimationFrame(tickPill);
  }
}

function getAnchorEntries(navbar) {
  if (cachedAnchors) return cachedAnchors;
  var links = toArray(navbar.querySelectorAll('.navbar-links > a'));
  cachedAnchors = [];
  links.forEach(function (link) {
    var href = link.getAttribute('href') || '';
    if (href.charAt(0) !== '#' || href.length < 2) return;
    var target = document.getElementById(href.slice(1));
    if (target) cachedAnchors.push({ link: link, target: target });
  });
  return cachedAnchors;
}

function computeSectionLink(navbar) {
  if (!navbar || window.scrollY <= 48) return null;

  var anchorLinks = getAnchorEntries(navbar);
  if (!anchorLinks.length) return null;

  var probeY = Math.max(138, window.innerHeight * 0.32);
  var matched = null;

  for (var i = 0; i < anchorLinks.length; i++) {
    if (anchorLinks[i].target.getBoundingClientRect().top <= probeY) {
      matched = anchorLinks[i].link;
    }
  }

  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
    matched = anchorLinks[anchorLinks.length - 1].link;
  }

  return matched;
}

function updateLiquidPillTarget(navbar, immediate) {
  if (!navbar || !shouldUseNavbarGlass()) return;

  var pill = ensureLiquidPill(navbar);
  if (!pill) return;

  var nextLink = pillState.hoveredLink || pillState.focusedLink || pillState.sectionLink || null;
  setActiveLinkClass(navbar, nextLink);

  if (!nextLink) {
    if (pillState.visible) {
      pillState.visible = false;
      pillState.targetGlareX = 50;
      schedulePillTick();
    } else {
      writePillCss(pill);
    }
    return;
  }

  var box = measureLinkTarget(navbar, nextLink);
  if (!box) return;

  var wasVisible = pillState.visible;
  pillState.targetX = box.x;
  pillState.targetY = box.y;
  pillState.targetW = box.w;
  pillState.targetH = box.h;
  if (!pillState.hoveredLink) {
    pillState.targetGlareX = 50;
  }

  if (!wasVisible || immediate) {
    pillState.x = box.x;
    pillState.y = box.y;
    pillState.w = box.w;
    pillState.h = box.h;
    pillState.vx = 0;
    pillState.vw = 0;
    pillState.scale = immediate || isReducedMotion() ? 1 : 0.93;
    pillState.vScale = 0;
    pillState.visible = true;
    if (immediate || isReducedMotion()) {
      writePillCss(pill);
      return;
    }
  } else {
    pillState.visible = true;
  }

  schedulePillTick();
}

function syncScrollSpy(navbar) {
  if (!navbar || !shouldUseNavbarGlass()) return;
  var nextSection = computeSectionLink(navbar);
  if (pillState.sectionLink === nextSection) return;
  pillState.sectionLink = nextSection;
  if (!pillState.hoveredLink && !pillState.focusedLink) {
    updateLiquidPillTarget(navbar, false);
  }
}

function bindNavPillInteractions(navbar) {
  if (!navbar || navbar.getAttribute('data-nav-glass-bound') === 'true') {
    return;
  }

  var container = getLinkContainer(navbar);
  var links = toArray(navbar.querySelectorAll('.navbar-links > a'));

  links.forEach(function (link) {
    link.addEventListener('pointerenter', function (event) {
      if (event.pointerType === 'touch') return;
      if (!shouldUseNavbarGlass()) return;
      pillState.hoveredLink = link;
      updateLiquidPillTarget(navbar, false);
    });

    link.addEventListener('focus', function () {
      if (!shouldUseNavbarGlass()) return;
      pillState.focusedLink = link;
      updateLiquidPillTarget(navbar, false);
    });

    link.addEventListener('blur', function () {
      if (pillState.focusedLink === link) {
        pillState.focusedLink = null;
        updateLiquidPillTarget(navbar, false);
      }
    });
  });

  if (container) {
    container.addEventListener('pointerleave', function () {
      if (!pillState.hoveredLink) return;
      pillState.hoveredLink = null;
      updateLiquidPillTarget(navbar, false);
    });
  }

  navbar.setAttribute('data-nav-glass-bound', 'true');
}

function bindMaterialController(navbar) {
  if (!navbar || navbar.getAttribute('data-material-bound') === 'true') return;

  navbar.addEventListener('pointerenter', function () {
    materialRect = navbar.getBoundingClientRect();
  });

  navbar.addEventListener('pointermove', function (event) {
    updateMaterialFromPointer(navbar, event);
  });

  navbar.addEventListener('pointerleave', function () {
    materialRect = null;
    pillState.hoveredLink = null;
    resetMaterialLight(navbar);
    updateLiquidPillTarget(navbar, false);
  });

  navbar.addEventListener('pointercancel', function () {
    materialRect = null;
    pillState.hoveredLink = null;
    resetMaterialLight(navbar);
    updateLiquidPillTarget(navbar, false);
  });

  navbar.addEventListener('focusin', function (event) {
    updateMaterialFromFocus(navbar, event.target);
  });

  navbar.addEventListener('focusout', function (event) {
    if (!event.relatedTarget || !navbar.contains(event.relatedTarget)) {
      resetMaterialLight(navbar);
    }
  });

  window.addEventListener('scroll', function () {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(function () {
      scrollFrame = 0;
      syncMaterialScroll(navbar);
      syncScrollSpy(navbar);
    });
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      pillState.hoveredLink = null;
      resetMaterialLight(navbar);
      updateLiquidPillTarget(navbar, true);
    }
  });

  window.addEventListener('blur', function () {
    materialRect = null;
    pillState.hoveredLink = null;
    resetMaterialLight(navbar);
    updateLiquidPillTarget(navbar, false);
  });

  navbar.setAttribute('data-material-bound', 'true');
  syncMaterialMode(navbar);
}

function applyResponsiveNavGlassConfig(navbar) {
  navbar.setAttribute('data-radius', isMobileViewport() ? '0' : '30');
  navbar.setAttribute('data-border', isMobileViewport() ? '0.1' : '0.16');
  navbar.setAttribute('data-edge', isMobileViewport() ? '0.14' : '0.22');
}

function teardownNavbar() {
  var navbar = getNavbar();
  if (navbar) {
    removeLiquidPill(navbar);
  }
  if (navbar && SiteGlass) {
    SiteGlass.unmount(navbar);
  }
  if (navbar) {
    navbar.removeAttribute('data-site-glass-ready');
  }
}

function initSiteGlassNav() {
  var navbar = getNavbar();
  if (!navbar) return;

  bindMaterialController(navbar);
  syncMaterialMode(navbar);

  if (!SiteGlass) return;

  if (!shouldUseNavbarGlass()) {
    teardownNavbar();
    return;
  }

  prepareNavLinks(navbar);
  bindNavPillInteractions(navbar);

  if (navbar.getAttribute('data-site-glass-ready') !== 'true') {
    applyResponsiveNavGlassConfig(navbar);
    SiteGlass.mount(navbar);
    navbar.setAttribute('data-site-glass-ready', 'true');
  }

  ensureLiquidPill(navbar);
  pillState.sectionLink = computeSectionLink(navbar);
  updateLiquidPillTarget(navbar, true);
}

function syncSiteGlassNav() {
  var navbar = getNavbar();
  if (!navbar) return;

  bindMaterialController(navbar);
  syncMaterialMode(navbar);

  if (!shouldUseNavbarGlass()) {
    teardownNavbar();
    return;
  }

  if (!SiteGlass) return;

  if (navbar.getAttribute('data-site-glass-ready') === 'true') {
    prepareNavLinks(navbar);
    bindNavPillInteractions(navbar);
    applyResponsiveNavGlassConfig(navbar);
    SiteGlass.render(navbar);
    ensureLiquidPill(navbar);
    pillState.sectionLink = computeSectionLink(navbar);
    updateLiquidPillTarget(navbar, true);
  } else {
    initSiteGlassNav();
  }
}

function bindMediaChange(query) {
  var queryList;
  if (!window.matchMedia) return;

  queryList = window.matchMedia(query);
  if (queryList.addEventListener) {
    queryList.addEventListener('change', syncSiteGlassNav);
  } else if (queryList.addListener) {
    queryList.addListener(syncSiteGlassNav);
  }
}

window.addEventListener('resize', function () {
  materialRect = null;
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(syncSiteGlassNav, 160);
});

bindMediaChange(REDUCED_TRANSPARENCY_QUERY);
bindMediaChange(REDUCED_MOTION_QUERY);
bindMediaChange(FINE_POINTER_QUERY);
bindMediaChange('(max-width: 900px)');

export { initSiteGlassNav };
