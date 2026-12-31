import {
  initLogoFallback,
  initMobileNavbar,
  requestFrame,
} from "../modules/core.js";
import { initPostcard } from "../modules/postcard-3d.js";

initLogoFallback();
      initMobileNavbar();

      var desktopGlassQuery = window.matchMedia && window.matchMedia("(min-width: 901px)");
      var glassPromise = null;
      function loadStylesheet(href) {
        if (!href) return Promise.resolve();
        var existing = document.querySelector('link[data-desktop-stylesheet="true"]');
        if (existing && existing.sheet) return Promise.resolve();
        return new Promise(function (resolve, reject) {
          var link = existing || document.createElement("link");
          link.addEventListener("load", resolve, { once: true });
          link.addEventListener("error", reject, { once: true });
          if (!existing) {
            link.rel = "stylesheet";
            link.href = href;
            link.setAttribute("data-desktop-stylesheet", "true");
            document.head.appendChild(link);
          }
        });
      }
      function loadDesktopGlass() {
        if (desktopGlassQuery && !desktopGlassQuery.matches) return;
        if (!glassPromise) {
          glassPromise = Promise.all([
            loadStylesheet(document.body.getAttribute("data-desktop-stylesheet")),
            import("../modules/glass-nav.js")
          ])
            .then(function (results) {
              requestFrame(function () {
                if (typeof window.requestIdleCallback === "function") {
                  window.requestIdleCallback(function () {
                    results[1].initSiteGlassNav();
                  }, { timeout: 120 });
                } else {
                  results[1].initSiteGlassNav();
                }
              });
            })
            .catch(function (error) {
              glassPromise = null;
              console.warn("Unable to load desktop navigation effects:", error);
            });
        }
      }
      loadDesktopGlass();

      if (desktopGlassQuery) {
        if (desktopGlassQuery.addEventListener) {
          desktopGlassQuery.addEventListener("change", loadDesktopGlass);
        } else if (desktopGlassQuery.addListener) {
          desktopGlassQuery.addListener(loadDesktopGlass);
        }
      }

      initPostcard();
