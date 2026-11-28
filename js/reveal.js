/* Apparitions au défilement — GSAP + ScrollTrigger.
   - Rien ne bouge si l'utilisateur a choisi « réduire les animations ».
   - Seulement transform + opacity (compositeur), une seule passe (once), lots groupés (batch).
   - Mobile : déplacements plus courts et plus rapides. */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var AUTO = "main section:not([data-hero]) :is(h2, h3, p, figure, li, form, address, dl, table, .map, [data-r])";
  var SKIP = ".actionbar, [data-r-skip], .rooms-sm, .opts, .chips";

  var mm = gsap.matchMedia();
  mm.add(
    { ok: "(prefers-reduced-motion: no-preference)", desk: "(min-width: 900px)" },
    function (ctx) {
      var ok = ctx.conditions.ok, desk = ctx.conditions.desk;
      if (!ok) return;

      /* 1. Arrivée du premier écran */
      var hero = document.querySelector("[data-hero]");
      if (hero) {
        var media = hero.querySelector("[data-hero-media]");
        var txt = hero.querySelectorAll("[data-hero-txt] > *");
        var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        if (media) tl.from(media, { autoAlpha: 0, scale: 1.035, y: desk ? 0 : 12, duration: desk ? 1 : 0.8, clearProps: "transform" });
        if (txt.length) tl.from(txt, { autoAlpha: 0, y: desk ? 22 : 14, duration: 0.6, stagger: 0.07, clearProps: "transform" }, media ? "-=0.6" : 0);
      }

      /* 2. Le reste de la page, au défilement */
      var all = gsap.utils.toArray(AUTO).filter(function (el) {
        return !el.closest(SKIP) && getComputedStyle(el).display !== "none";
      });
      var els = all.filter(function (el) {
        for (var p = el.parentElement; p; p = p.parentElement) if (all.indexOf(p) > -1) return false;
        return true;
      });
      gsap.set(els, { autoAlpha: 0, y: desk ? 28 : 16 });
      ScrollTrigger.batch(els, {
        start: "top 90%",
        once: true,
        interval: 0.08,
        batchMax: desk ? 8 : 5,
        onEnter: function (batch) {
          gsap.to(batch, {
            autoAlpha: 1, y: 0, duration: desk ? 0.8 : 0.55, ease: "power3.out",
            stagger: desk ? 0.08 : 0.06, overwrite: true, clearProps: "transform,opacity,visibility"
          });
        }
      });

      /* 3. Les photos glissent un peu en entrant (bureau seulement : moins de travail sur mobile) */
      if (desk) {
        gsap.utils.toArray("[data-drift] img").forEach(function (img) {
          gsap.fromTo(img, { yPercent: -4, scale: 1.08 }, {
            yPercent: 4, scale: 1.08, ease: "none",
            scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 }
          });
        });
      }
    }
  );
  /* Les images et la carte changent la hauteur de la page : on recalcule une fois tout chargé */
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
