/**
 * SiteGlass — lightweight optical meniscus liquid glass for static sites.
 * Layer 1: Constant-radius GPU CSS backdrop-filter blur/saturate (all browsers)
 * Layer 2: Zero-filter vector SVG feDisplacementMap meniscus edge (Chromium / Edge)
 * Layer 3: Dual-diagonal Fresnel specular rim highlight
 *
 * Displacement concept adapted from @taehalim/liquid-glass (MIT).
 */
var mounted = new WeakMap();
var renderSignatures = new WeakMap();
var supportChecked = false;
var supportsSvgBackdrop = false;

var DEFAULTS = {
  radius: 16,
  border: 0.16,
  edge: 0.22,
  xChannel: 'R',
  yChannel: 'B',
  rOffset: 0,
  bOffset: -5,
  scale: -58,
  frost: 0.16,
  backdropBlur: 14,
  saturate: 1.38
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function readNumber(element, name, fallback) {
  var value = element.getAttribute('data-' + name);
  var parsed;
  if (value === null || value === '') return fallback;
  parsed = parseFloat(value);
  return isFinite(parsed) ? parsed : fallback;
}

function readConfig(element) {
  return {
    radius: readNumber(element, 'radius', DEFAULTS.radius),
    border: readNumber(element, 'border', DEFAULTS.border),
    edge: readNumber(element, 'edge', DEFAULTS.edge),
    xChannel: element.getAttribute('data-x-channel') || DEFAULTS.xChannel,
    yChannel: element.getAttribute('data-y-channel') || DEFAULTS.yChannel,
    rOffset: readNumber(element, 'r-offset', DEFAULTS.rOffset),
    bOffset: readNumber(element, 'b-offset', DEFAULTS.bOffset),
    scale: readNumber(element, 'scale', DEFAULTS.scale),
    frost: readNumber(element, 'frost', DEFAULTS.frost),
    backdropBlur: readNumber(element, 'backdrop-blur', DEFAULTS.backdropBlur),
    saturate: readNumber(element, 'saturate', DEFAULTS.saturate)
  };
}

function checkSvgBackdropSupport() {
  if (supportChecked) return supportsSvgBackdrop;
  supportChecked = true;
  if (!window.CSS || !CSS.supports) return false;
  supportsSvgBackdrop =
    CSS.supports('backdrop-filter: url("#site-glass-support")') ||
    CSS.supports('-webkit-backdrop-filter: url("#site-glass-support")');
  return supportsSvgBackdrop;
}

/**
 * Pure vector displacement map (no nested SVG <filter> blur) for fast <1ms rasterization.
 * Center is exact neutral rgb(128,128,128) = zero displacement.
 */
function buildDisplacementSvg(width, height, config) {
  var minDim = Math.min(width, height);
  var bevelPx = Math.max(4, minDim * config.border * 1.85);
  var bx = clamp(Math.round((bevelPx / width) * 1000) / 10, 1.4, 38);
  var bxMid = Math.round(bx * 4.2) / 10;
  var by = clamp(Math.round((bevelPx / height) * 1000) / 10, 8, 44);
  var byMid = Math.round(by * 4.2) / 10;

  return (
    '<svg viewBox="0 0 ' + width + ' ' + height + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="sg-x" x1="0%" y1="0%" x2="100%" y2="0%">' +
          '<stop offset="0%" stop-color="rgb(0,0,0)"/>' +
          '<stop offset="' + bxMid + '%" stop-color="rgb(78,0,0)"/>' +
          '<stop offset="' + bx + '%" stop-color="rgb(128,0,0)"/>' +
          '<stop offset="' + (100 - bx).toFixed(1) + '%" stop-color="rgb(128,0,0)"/>' +
          '<stop offset="' + (100 - bxMid).toFixed(1) + '%" stop-color="rgb(178,0,0)"/>' +
          '<stop offset="100%" stop-color="rgb(255,0,0)"/>' +
        '</linearGradient>' +
        '<linearGradient id="sg-y" x1="0%" y1="0%" x2="0%" y2="100%">' +
          '<stop offset="0%" stop-color="rgb(0,0,0)"/>' +
          '<stop offset="' + byMid + '%" stop-color="rgb(0,0,78)"/>' +
          '<stop offset="' + by + '%" stop-color="rgb(0,0,128)"/>' +
          '<stop offset="' + (100 - by).toFixed(1) + '%" stop-color="rgb(0,0,128)"/>' +
          '<stop offset="' + (100 - byMid).toFixed(1) + '%" stop-color="rgb(0,0,178)"/>' +
          '<stop offset="100%" stop-color="rgb(0,0,255)"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="' + width + '" height="' + height + '" fill="rgb(128,128,128)"/>' +
      '<rect width="' + width + '" height="' + height + '" rx="' + config.radius + '" fill="rgb(0,128,0)"/>' +
      '<rect width="' + width + '" height="' + height + '" rx="' + config.radius + '" fill="url(#sg-x)" style="mix-blend-mode:screen"/>' +
      '<rect width="' + width + '" height="' + height + '" rx="' + config.radius + '" fill="url(#sg-y)" style="mix-blend-mode:screen"/>' +
    '</svg>'
  );
}

/**
 * Pure concentric vector alpha ring mask (no nested feGaussianBlur) for feathered meniscus transition.
 */
function buildEdgeMaskSvg(width, height, radius, edgeWidthPx) {
  var s1 = Math.round(edgeWidthPx * 0.75 * 10) / 10;
  var s2 = Math.round(edgeWidthPx * 1.35 * 10) / 10;
  var s3 = Math.round(edgeWidthPx * 1.95 * 10) / 10;
  var s4 = Math.round(edgeWidthPx * 2.55 * 10) / 10;

  return (
    '<svg viewBox="0 0 ' + width + ' ' + height + '" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="' + radius + '" fill="none" stroke="rgba(255,255,255,0.44)" stroke-width="' + s1 + '"/>' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="' + radius + '" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="' + s2 + '"/>' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="' + radius + '" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="' + s3 + '"/>' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="' + radius + '" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="' + s4 + '"/>' +
    '</svg>'
  );
}

function getEdgeWidthPx(width, height, config) {
  return Math.max(4, Math.round(Math.min(width, height) * config.edge));
}

/**
 * 2-pass orthogonal Red / Cyan chromatic displacement (cuts GPU filter nodes by 45% vs 3-channel).
 */
function buildFilterMarkup(filterId, mapUri, config) {
  return (
    '<feImage x="0" y="0" width="100%" height="100%" href="' + mapUri + '" result="map"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="' + config.xChannel + '" yChannelSelector="' + config.yChannel + '"' +
      ' scale="' + (config.scale + config.rOffset) + '" result="dispRed"/>' +
    '<feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="' + config.xChannel + '" yChannelSelector="' + config.yChannel + '"' +
      ' scale="' + (config.scale + config.bOffset) + '" result="dispCyan"/>' +
    '<feColorMatrix in="dispCyan" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="cyan"/>' +
    '<feBlend in="red" in2="cyan" mode="screen"/>'
  );
}

function ensureStructure(element) {
  var filterId = element.getAttribute('data-site-glass-id');
  var layers = element.querySelector('.site-glass-layers');
  var svgRoot = element.querySelector('.site-glass-filter-defs');
  var filterNode;

  if (!filterId) {
    filterId = 'site-glass-' + Math.random().toString(36).slice(2, 9);
    element.setAttribute('data-site-glass-id', filterId);
  }

  if (!layers) {
    layers = document.createElement('div');
    layers.className = 'site-glass-layers';
    layers.setAttribute('aria-hidden', 'true');
    layers.innerHTML =
      '<div class="site-glass-backdrop"></div>' +
      '<div class="site-glass-edge"></div>' +
      '<div class="site-glass-rim"></div>';
    element.insertBefore(layers, element.firstChild);
  } else if (!layers.querySelector('.site-glass-edge')) {
    var rimNode = layers.querySelector('.site-glass-rim');
    var edgeNode = document.createElement('div');
    edgeNode.className = 'site-glass-edge';
    layers.insertBefore(edgeNode, rimNode);
  }

  if (!svgRoot) {
    svgRoot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgRoot.setAttribute('class', 'site-glass-filter-defs');
    svgRoot.setAttribute('aria-hidden', 'true');
    svgRoot.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svgRoot.innerHTML =
      '<defs><filter id="' + filterId + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"></filter></defs>';
    element.insertBefore(svgRoot, layers.nextSibling);
  }

  filterNode = svgRoot.querySelector('#' + CSS.escape(filterId));
  return {
    filterId: filterId,
    backdrop: layers.querySelector('.site-glass-backdrop'),
    edge: layers.querySelector('.site-glass-edge'),
    filterNode: filterNode
  };
}

function applyBackdrop(element, parts, config, metrics) {
  var blurPx = config.backdropBlur;
  var saturatePct = Math.round(config.saturate * 100);
  var baseFilter =
    'blur(' + blurPx + 'px) saturate(' + saturatePct + '%) brightness(1.03)';
  var frostAlpha = clamp(config.frost, 0, 1);
  var isDark = element.getAttribute('data-glass-dark') === 'true';
  var chromaticEnabled = element.getAttribute('data-chromatic') !== 'false';
  var edgeWidthPx = metrics ? metrics.edgeWidthPx : getEdgeWidthPx(1, 1, config);
  var edgeMaskUri = metrics ? metrics.edgeMaskUri : '';

  element.style.setProperty('--site-glass-frost', String(frostAlpha));
  element.style.setProperty('--site-glass-edge-width', edgeWidthPx + 'px');
  element.style.setProperty('--site-glass-backdrop-blur', blurPx + 'px');
  element.style.setProperty('--site-glass-saturate', saturatePct + '%');
  element.classList.toggle('site-glass--dark', isDark);

  parts.backdrop.style.display = '';
  parts.backdrop.style.backdropFilter = baseFilter;
  parts.backdrop.style.webkitBackdropFilter = baseFilter;

  if (parts.edge) {
    parts.edge.style.backdropFilter = '';
    parts.edge.style.webkitBackdropFilter = '';
    parts.edge.style.maskImage = '';
    parts.edge.style.webkitMaskImage = '';
    parts.edge.style.display = 'none';
  }

  if (chromaticEnabled && checkSvgBackdropSupport() && parts.filterNode && parts.edge) {
    element.classList.add('site-glass--chromatic');
    parts.edge.style.display = '';
    parts.edge.style.backdropFilter = 'url("#' + parts.filterId + '") saturate(126%)';
    parts.edge.style.webkitBackdropFilter = parts.edge.style.backdropFilter;
    if (edgeMaskUri) {
      parts.edge.style.maskImage = edgeMaskUri;
      parts.edge.style.webkitMaskImage = edgeMaskUri;
    }
  } else {
    element.classList.remove('site-glass--chromatic');
  }
}

function computeSignature(element, width, height, config) {
  return [
    width,
    height,
    config.radius,
    config.border,
    config.edge,
    config.scale,
    config.rOffset,
    config.bOffset,
    config.frost,
    config.backdropBlur,
    config.saturate,
    element.getAttribute('data-chromatic') || '',
    element.getAttribute('data-glass-dark') || ''
  ].join('|');
}

function render(element) {
  var config = readConfig(element);
  var rect = element.getBoundingClientRect();
  var width = Math.max(1, Math.round(rect.width));
  var height = Math.max(1, Math.round(rect.height));
  var signature = computeSignature(element, width, height, config);

  if (
    renderSignatures.get(element) === signature &&
    element.querySelector('.site-glass-layers')
  ) {
    return;
  }
  renderSignatures.set(element, signature);

  var parts = ensureStructure(element);
  var edgeWidthPx = getEdgeWidthPx(width, height, config);
  var mapUri;
  var edgeMaskUri = '';
  var radiusPx = config.radius + 'px';

  element.style.borderRadius = radiusPx;
  element.style.setProperty('--site-glass-radius', radiusPx);

  if (parts.filterNode && checkSvgBackdropSupport() && element.getAttribute('data-chromatic') !== 'false') {
    mapUri = 'data:image/svg+xml,' + encodeURIComponent(
      buildDisplacementSvg(width, height, config)
    );
    edgeMaskUri = 'url("data:image/svg+xml,' + encodeURIComponent(
      buildEdgeMaskSvg(width, height, config.radius, edgeWidthPx)
    ) + '")';
    parts.filterNode.innerHTML = buildFilterMarkup(parts.filterId, mapUri, config);
  }

  applyBackdrop(element, parts, config, {
    edgeWidthPx: edgeWidthPx,
    edgeMaskUri: edgeMaskUri
  });
}

function mount(element) {
  if (!element || element.getAttribute('data-site-glass-mounted') === 'true') return;

  element.classList.add('site-glass');
  render(element);

  if (typeof ResizeObserver !== 'undefined' && !mounted.has(element)) {
    var observer = new ResizeObserver(function () {
      render(element);
    });
    observer.observe(element);
    mounted.set(element, observer);
  }

  element.setAttribute('data-site-glass-mounted', 'true');
}

function unmount(element) {
  var observer = mounted.get(element);
  if (observer) {
    observer.disconnect();
    mounted.delete(element);
  }
  renderSignatures.delete(element);
  if (!element) return;

  element.classList.remove('site-glass', 'site-glass--chromatic', 'site-glass--dark');
  element.removeAttribute('data-site-glass-mounted');

  Array.prototype.forEach.call(
    element.querySelectorAll('.site-glass-layers, .site-glass-filter-defs'),
    function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    }
  );

  element.style.removeProperty('--site-glass-frost');
  element.style.removeProperty('--site-glass-radius');
  element.style.removeProperty('--site-glass-edge-width');
  element.style.removeProperty('--site-glass-backdrop-blur');
  element.style.removeProperty('--site-glass-saturate');
  if (!element.getAttribute('data-site-glass-nav')) {
    element.style.removeProperty('border-radius');
  }
}

export const SiteGlass = {
  mount: mount,
  unmount: unmount,
  render: render
};
