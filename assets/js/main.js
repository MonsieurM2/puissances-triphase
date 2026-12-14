/* Puissances en triphasé — interactions légères */
(function () {
  "use strict";

  /* ---------- menu mobile ---------- */
  var navButton = document.querySelector(".navbtn");
  var nav = document.getElementById("nav");
  if (navButton && nav) {
    navButton.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navButton.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("is-open");
        navButton.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        nav.classList.remove("is-open");
        navButton.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- sommaire : lien actif ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length) {
    var byId = {};
    tocLinks.forEach(function (link) {
      var id = decodeURIComponent(link.getAttribute("href").slice(1));
      if (id) byId[id] = link;
    });
    var targets = Array.prototype.slice.call(document.querySelectorAll("[id]")).filter(function (el) {
      return byId[el.id];
    });
    var current = null;
    var ticking = false;

    var setActive = function (id) {
      if (current === id) return;
      current = id;
      tocLinks.forEach(function (link) {
        link.classList.toggle("is-active", link === byId[id]);
      });
    };

    var onScroll = function () {
      ticking = false;
      var line = 140;
      var activeId = targets.length ? targets[0].id : null;
      targets.forEach(function (el) {
        if (el.getBoundingClientRect().top <= line) activeId = el.id;
      });
      if (activeId) setActive(activeId);
    };

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    }, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- calculateur ---------- */
  var calc = document.getElementById("calc");
  if (calc) {
    var fields = ["u", "i", "p1", "p2"].map(function (key) {
      return document.getElementById("calc-" + key);
    });
    var out = {
      p: document.getElementById("out-p"),
      q: document.getElementById("out-q"),
      s: document.getElementById("out-s"),
      phi: document.getElementById("out-phi"),
      cos: document.getElementById("out-cos"),
      nature: document.getElementById("out-nature"),
      verdict: document.getElementById("out-verdict")
    };
    var number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
    var decimal = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    var cosine = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    var minus = function (text) { return text.replace("-", "−"); };

    var readNumber = function (input) {
      if (!input) return NaN;
      var value = parseFloat(String(input.value).replace(",", "."));
      return Number.isFinite(value) ? value : NaN;
    };

    var update = function () {
      var U = readNumber(fields[0]);
      var I = readNumber(fields[1]);
      var P1 = readNumber(fields[2]);
      var P2 = readNumber(fields[3]);

      if (![U, I, P1, P2].every(Number.isFinite) || U <= 0 || I <= 0) {
        Object.keys(out).forEach(function (key) {
          if (key !== "verdict") out[key].textContent = "—";
        });
        out.verdict.textContent = "Entrez U, I, P1 et P2 pour vérifier le relevé.";
        return;
      }

      var P = P1 + P2;
      var Q = Math.sqrt(3) * (P1 - P2);
      var S = Math.sqrt(3) * U * I;
      var phi = Math.atan2(Q, P) * 180 / Math.PI;
      var cosPhi = S > 0 ? P / S : 0;

      out.p.textContent = number.format(P) + " W";
      out.q.textContent = minus(number.format(Q)) + " var";
      out.s.textContent = number.format(S) + " VA";
      out.phi.textContent = minus(decimal.format(phi)) + " °";
      out.cos.textContent = cosine.format(cosPhi);

      var nature;
      if (Math.abs(phi) < 0.7) {
        nature = "Résistive";
      } else if (Q > 0) {
        nature = "Inductive";
      } else {
        nature = "Capacitive";
      }
      out.nature.textContent = nature;

      var phrase = nature === "Résistive" ?
        "Q ≈ 0 : la charge est purement résistive (φ ≈ 0)." :
        "Q " + (Q >= 0 ? "positif" : "négatif") + " : la charge est " + nature.toLowerCase() + ".";
      if (Math.abs(phi) > 60) {
        phrase += " Au-delà de 60°, l'une des deux lectures peut devenir négative : gardez son signe dans la somme.";
      }
      out.verdict.textContent = phrase + " Vérifiez la cohérence avec cos φ = P/S = " +
        cosine.format(cosPhi) + ".";
    };

    fields.forEach(function (input) {
      if (input) input.addEventListener("input", update);
    });
    update();
  }

  /* ---------- questions flash ---------- */
  var filterBox = document.querySelector(".filters");
  if (filterBox) {
    var chips = Array.prototype.slice.call(filterBox.querySelectorAll(".chip"));
    var cards = Array.prototype.slice.call(document.querySelectorAll(".qcard"));
    var count = document.querySelector(".qcount");
    var toggleAll = document.getElementById("toggle-all");
    var total = cards.length;

    var refreshCount = function (shown) {
      if (!count) return;
      count.textContent = shown + (shown === total ? " questions affichées" : " sur " + total + " questions");
    };

    var applyFilter = function (theme) {
      var shown = 0;
      cards.forEach(function (card) {
        var visible = theme === "all" || card.getAttribute("data-theme") === theme;
        card.classList.toggle("hidden", !visible);
        if (visible) shown += 1;
      });
      refreshCount(shown);
    };

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (other) { other.setAttribute("aria-pressed", "false"); });
        chip.setAttribute("aria-pressed", "true");
        applyFilter(chip.getAttribute("data-filter"));
      });
    });

    if (toggleAll) {
      toggleAll.addEventListener("click", function () {
        var open = toggleAll.getAttribute("data-open") === "true";
        cards.forEach(function (card) {
          var details = card.querySelector("details");
          if (details) details.open = !open;
        });
        toggleAll.setAttribute("data-open", open ? "false" : "true");
        toggleAll.textContent = open ? "Tout déplier" : "Tout replier";
      });
    }

    applyFilter("all");
  }
})();
