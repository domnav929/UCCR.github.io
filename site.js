/* UCCR — shared site behaviour */
(function () {
  "use strict";

  if (typeof stageOK !== "undefined" && stageOK && window.UCCR_RELEASE.reviewHistory === true) {
    const review = document.createElement("p");
    review.className = "container";
    review.textContent = "Development review · Historical results are preliminary";
    document.querySelector("main")?.prepend(review);
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  if (toggle && menu) {
    var setOpen = function (open) {
      menu.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    };

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 940) setOpen(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll("[data-reveal]");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reveals.length && "IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Scroll spy for in-page nav links ---------- */
  var pageLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"]')
  );

  if (pageLinks.length && "IntersectionObserver" in window) {
    var map = new Map();
    pageLinks.forEach(function (link) {
      var section = document.getElementById(link.getAttribute("href").slice(1));
      if (section) map.set(section, link);
    });

    var setActive = function (link) {
      pageLinks.forEach(function (l) {
        var on = l === link;
        l.classList.toggle("active", on);
        if (on) l.setAttribute("aria-current", "page");
        else l.removeAttribute("aria-current");
      });
    };

    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && map.has(entry.target)) {
            setActive(map.get(entry.target));
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    map.forEach(function (_link, section) { spy.observe(section); });
  }

  /* ---------- Hero gallery ---------- */
  var galleryTimer = null;

  function initGallery() {
    var gallery = document.querySelector("[data-gallery]");
    if (!gallery) return;

    var slides = gallery.querySelectorAll(".gallery-slide");
    var dots = gallery.querySelectorAll(".gallery-dot");
    if (!slides.length) return;

    var index = 0;

    var show = function (n) {
      index = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle("is-active", i === index);
        s.setAttribute("aria-hidden", i === index ? "false" : "true");
      });
      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === index);
        d.setAttribute("aria-selected", i === index ? "true" : "false");
      });
    };

    var stop = function () { if (galleryTimer) window.clearInterval(galleryTimer); };
    var start = function () {
      if (reduce || slides.length < 2) return;
      stop();
      galleryTimer = window.setInterval(function () { show(index + 1); }, 6000);
    };

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { show(i); start(); });
    });

    gallery.querySelectorAll("[data-gallery-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        show(index + Number(btn.getAttribute("data-gallery-step")));
        start();
      });
    });

    if (!gallery.dataset.galleryBound) {
      gallery.addEventListener("mouseenter", stop);
      gallery.addEventListener("mouseleave", start);
      document.addEventListener("visibilitychange", function () {
        document.hidden ? stop() : start();
      });
      gallery.dataset.galleryBound = "1";
    }

    show(0);
    start();
  }

  initGallery();
  document.addEventListener("uccr:gallery-replaced", initGallery);

  /* ---------- Footer year ---------- */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
