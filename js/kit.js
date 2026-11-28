/* Petits outils partagés par les maquettes. Aucune dépendance. */
window.kit = (function () {
  var TZ = "Africa/Kinshasa";
  function el(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* Heure de Kinshasa : {d: 0-6 (dim=0), m: minutes depuis minuit} */
  function kinNow() {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    var d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
    return { d: d, m: (+o.hour) * 60 + (+o.minute) };
  }

  /* Puces de jours. opts: {n, name, closed:[0..6], first:'Aujourd'hui'} */
  function days(box, opts) {
    opts = opts || {}; var n = opts.n || 6, now = new Date(), made = 0, i = 0;
    while (made < n && i < 21) {
      var d = new Date(now); d.setDate(now.getDate() + i);
      var wd = d.getDay();
      if (!(opts.closed && opts.closed.indexOf(wd) > -1)) {
        var full = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
        var lab = i === 0 ? (opts.first || "Aujourd'hui") : i === 1 ? "Demain" : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
        var l = document.createElement("label"); l.className = "opt";
        l.innerHTML = '<input type="radio" name="' + (opts.name || "jour") + '"><span></span>';
        var inp = l.querySelector("input"); inp.value = (i === 0 ? "aujourd'hui, " : i === 1 ? "demain, " : "") + full; inp.dataset.wd = wd;
        if (made === 0) inp.checked = true;
        l.querySelector("span").textContent = lab; box.appendChild(l); made++;
      }
      i++;
    }
  }

  function counter(group, start, min, max) {
    var v = start, out = el("output", group);
    all("button", group).forEach(function (b) {
      b.addEventListener("click", function () { v = Math.min(max, Math.max(min, v + (+b.dataset.d))); out.textContent = v; });
    });
    return function () { return v; };
  }

  function checked(form, name) {
    return all('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; });
  }

  function wa(form, number, build) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = build(form); if (!msg) return;
      window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
  }

  /* Barre d'action : cachée tant que les boutons du héros ou le formulaire sont visibles */
  function bar(barSel, watchSels) {
    var b = el(barSel); if (!b || !("IntersectionObserver" in window)) return;
    var seen = new Set(); b.classList.add("away");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { en.isIntersecting ? seen.add(en.target) : seen.delete(en.target); });
      b.classList.toggle("away", seen.size > 0);
    }, { threshold: 0.15 });
    watchSels.forEach(function (s) { var t = el(s); if (t) io.observe(t); });
  }

  /* Statut ouvert/fermé. sched: {0:[[start,end]],1:[[...]]...} en minutes; absent = fermé */
  function openStatus(node, sched) {
    if (!node) return;
    function fmt(m) { var h = Math.floor(m / 60) % 24, mm = m % 60; return h + "h" + (mm ? String(mm).padStart(2, "0") : ""); }
    function upd() {
      var n = kinNow(), today = sched[n.d] || [], open = null;
      today.forEach(function (r) { if (n.m >= r[0] && n.m < r[1]) open = r; });
      /* plage qui déborde après minuit, commencée la veille */
      (sched[(n.d + 6) % 7] || []).forEach(function (r) { if (r[1] > 1440 && n.m < r[1] - 1440) open = [r[0], r[1]]; });
      if (open) { node.textContent = "Ouvert maintenant · jusqu'à " + fmt(open[1]); node.dataset.state = "open"; return; }
      for (var k = 0; k < 7; k++) {
        var dd = (n.d + k) % 7, rs = sched[dd] || [];
        for (var j = 0; j < rs.length; j++) {
          if (k > 0 || rs[j][0] > n.m) {
            var when = k === 0 ? "aujourd'hui" : k === 1 ? "demain" : ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][dd];
            node.textContent = "Fermé · ouvre " + when + " à " + fmt(rs[j][0]); node.dataset.state = "closed"; return;
          }
        }
      }
    }
    upd(); setInterval(upd, 60000);
  }

  /* Carte à plusieurs adresses : boutons [data-map-q] changent l'iframe */
  function mapSwitch(root) {
    if (!root) return;
    var fr = el("iframe", root), go = el(".map-go", root);
    all("[data-map-q]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        all("[data-map-q]", root).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        var q = encodeURIComponent(b.dataset.mapQ);
        fr.src = "https://maps.google.com/maps?q=" + q + "&z=16&hl=fr&output=embed";
        if (go) go.href = "https://www.google.com/maps/dir/?api=1&destination=" + q;
      });
    });
  }

  return { el: el, all: all, days: days, counter: counter, checked: checked, wa: wa, bar: bar, openStatus: openStatus, mapSwitch: mapSwitch, kinNow: kinNow };
})();
