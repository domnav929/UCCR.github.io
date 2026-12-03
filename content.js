/* =============================================================
   UCCR — public content loader

   Every section this touches already contains hand-written HTML.
   That HTML is what visitors see first, and what they keep seeing
   if Supabase is slow, paused, or not set up yet. When the
   database answers, the section is re-rendered from it.

   Nothing here can leave the page blank.
   ============================================================= */
(function () {
  "use strict";

  var UCCR = window.UCCR;
  if (!UCCR || !UCCR.configured) return;
  var db = UCCR.client;

  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var img = UCCR.mediaUrl;

  function slot(name) {
    return document.querySelector('[data-uccr="' + name + '"]');
  }

  /* Replace a section's contents, but only if we actually got rows. */
  function render(name, rows, build) {
    var el = slot(name);
    if (!el || !rows || !rows.length) return;
    try {
      el.innerHTML = rows.map(build).join("");
      el.dispatchEvent(new CustomEvent("uccr:rendered", { bubbles: true }));
    } catch (err) {
      console.warn("[UCCR] Could not render " + name + ":", err);
    }
  }

  function query(table, order) {
    return db.from(table).select("*").order(order || "sort_order", { ascending: true });
  }

  function warn(table) {
    return function (res) {
      if (res.error) console.warn("[UCCR] " + table + ":", res.error.message);
      return res.data || [];
    };
  }

  function load(table, order) {
    return query(table, order).then(warn(table), function (e) {
      console.warn("[UCCR] " + table + " unreachable:", e);
      return [];
    });
  }

  /* ---------------------------------------------- hero gallery */
  function heroSlides(rows) {
    var el = slot("hero");
    if (!el || !rows.length) return;

    var dots = el.querySelector(".gallery-dots");
    var prev = el.querySelector(".gallery-btn.prev");
    var next = el.querySelector(".gallery-btn.next");

    Array.prototype.forEach.call(el.querySelectorAll(".gallery-slide"), function (s) {
      s.remove();
    });

    var html = rows.map(function (r, i) {
      return (
        '<div class="gallery-slide' + (i === 0 ? " is-active" : "") + '"' +
        (i === 0 ? "" : ' aria-hidden="true"') + ">" +
        '<img src="' + esc(img(r.image_path)) + '" alt="' + esc(r.alt) + '"' +
        (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + " />" +
        (r.caption ? '<div class="gallery-caption">' + esc(r.caption) + "</div>" : "") +
        "</div>"
      );
    }).join("");

    el.insertAdjacentHTML("afterbegin", html);

    if (dots) {
      dots.innerHTML = rows.map(function (_r, i) {
        return (
          '<button class="gallery-dot' + (i === 0 ? " is-active" : "") +
          '" type="button" role="tab" aria-selected="' + (i === 0) +
          '" aria-label="Image ' + (i + 1) + '"></button>'
        );
      }).join("");
    }
    if (prev) prev.hidden = rows.length < 2;
    if (next) next.hidden = rows.length < 2;
    if (dots) dots.hidden = rows.length < 2;

    document.dispatchEvent(new CustomEvent("uccr:gallery-replaced"));
  }

  /* ---------------------------------------------- news */
  function newsHtml(r) {
    var links = "";
    if (r.link_url) {
      links =
        '<div class="news-links"><a class="link-tile" href="' + esc(r.link_url) + '">' +
        '<span class="link-tile-label">' + esc(r.link_label || "Read more") + "</span>" +
        '<span class="link-tile-text">' + esc(r.title) + "</span></a></div>";
    }
    return (
      '<div class="news-media"><img src="' + esc(img(r.image_path)) +
      '" alt="' + esc(r.title) + '" loading="lazy" /></div>' +
      '<div class="news-copy">' +
      '<span class="news-badge">' + esc(r.badge || "Latest news") + "</span>" +
      "<h2>" + esc(r.title) + "</h2>" +
      '<p class="lead">' + esc(r.body) + "</p>" +
      links +
      "</div>"
    );
  }

  /* ---------------------------------------------- pillars */
  function pillarHtml(r) {
    var mission = {
      teamwork: "Work across experience levels and majors, share design and manufacturing knowledge, and help one another troubleshoot and improve every build.",
      education: "Develop hands-on skills in CAD, fabrication, electronics, and testing. Experienced members mentor new builders from their first concept through their first competition.",
      competition: "Put designs to the test in internal, regional, and national competitions, learn from each match, and represent Cincinnati engineering with good sportsmanship."
    };
    return '<article class="pillar"><h3 class="pillar-heading">' + esc(r.title) + '</h3><div class="pillar-media"><img src="' + esc(img(r.image_path)) + '" alt="' + esc(r.alt) + '" loading="lazy" /></div><div class="pillar-body">' + esc(mission[String(r.title).toLowerCase()] || r.caption) + '</div></article>';
  }

  /* ---------------------------------------------- sponsors */
  function sponsorHtml(r) {
    var logo = '<img src="' + esc(img(r.logo_path)) + '" alt="' + esc(r.name) + '" loading="lazy" /><span class="sponsor-name">' + esc(r.name) + '</span>';
    var theme = r.logo_theme === "dark" ? ' data-logo-theme="dark"' : '';
    return r.url ? '<a class="sponsor-tile"' + theme + ' href="' + esc(r.url) + '" target="_blank" rel="noopener">' + logo + '</a>' : '<div class="sponsor-tile"' + theme + '>' + logo + '</div>';
  }

  /* ---------------------------------------------- the pit */
  function botCardHtml(r) {
    return (
      '<a class="bot-card" href="bot.html?bot=' + encodeURIComponent(r.slug) + '">' +
      '<div class="bot-card-media"><img src="' + esc(img(r.image_path)) +
      '" alt="' + esc(r.name) + '" loading="lazy" /></div>' +
      '<div class="bot-card-body">' +
      (r.tag ? '<span class="tag">' + esc(r.tag) + "</span>" : "") +
      "<h3>" + esc(r.name) + "</h3>" +
      "<p>" + esc(r.summary) + "</p></div></a>"
    );
  }

  function timelineHtml(r) {
    return (
      '<div class="timeline-item">' +
      '<div class="timeline-date">' + esc(r.date_label) + "</div>" +
      "<h3>" + esc(r.title) + "</h3>" +
      "<p>" + esc(r.body) + "</p></div>"
    );
  }

  /* ---------------------------------------------- resources */
  function resourceHtml(r) {
    var inner =
      '<div class="resource-icon"><i class="' + esc(r.icon) + '" aria-hidden="true"></i></div>' +
      "<h3>" + esc(r.title) + "</h3><p>" + esc(r.description) + "</p>";
    var href = r.url || null;
    if (!href && r.file_path) href = "#";
    return href
      ? '<a class="resource-card" href="' + esc(href) + '"' +
        (r.file_path ? ' data-file="' + esc(r.file_path) + '"' : "") +
        (r.url ? ' target="_blank" rel="noopener"' : "") + ">" + inner + "</a>"
      : '<article class="resource-card">' + inner + "</article>";
  }

  /* ---------------------------------------------- single bot page */
  function renderBotPage() {
    var host = slot("bot");
    if (!host) return;
    var wanted = new URLSearchParams(location.search).get("bot");
    if (!wanted) return;

    db.from("bots").select("*").eq("slug", wanted).limit(1).then(function (res) {
      var r = res.data && res.data[0];
      if (!r) {
        host.innerHTML =
          '<a class="back-link" href="pits.html">Back to the pit</a>' +
          '<h1 class="display">Bot not found</h1>' +
          '<p class="lead">That machine is not in the pit yet.</p>';
        return;
      }
      document.title = "UCCR | " + r.name;

      var specs = (r.specs || []).map(function (s) {
        return (
          "<li><span class=\"spec-key\">" + esc(s.key) + "</span>" +
          '<span class="spec-val">' + esc(s.value) + "</span></li>"
        );
      }).join("");

      var storedRecord = window.UCCRRobotRecords && window.UCCRRobotRecords.record(r);
      if (storedRecord && !window.UCCRRobotRecords.recordSpec(r)) {
        specs += '<li><span class="spec-key">Record</span><span class="spec-val">' + esc(storedRecord) + '</span></li>';
      }

      var gallery = (r.gallery || []).map(function (g) {
        return (
          '<div class="media" style="aspect-ratio: 3 / 2">' +
          '<img src="' + esc(img(g.path)) + '" alt="' + esc(g.alt) + '" loading="lazy" /></div>'
        );
      }).join("");

      host.innerHTML =
        '<a class="back-link" href="pits.html">Back to the pit</a>' +
        '<div class="bot-hero"><div>' +
        (r.tag ? '<span class="tag">' + esc(r.tag) + "</span>" : "") +
        '<h1 class="display" style="font-size: clamp(2.4rem, 5.4vw, 4rem)">' + esc(r.name) + "</h1>" +
        '<p class="lead">' + esc(r.description) + "</p>" +
        (specs ? '<ul class="spec-list">' + specs + "</ul>" : "") +
        "</div>" +
        '<div class="bot-hero-media"><img src="' + esc(img(r.image_path)) +
        '" alt="' + esc(r.name) + '" /></div></div>' +
        (gallery
          ? '<div class="bot-gallery"><div class="section-head" style="margin-top:56px">' +
            '<span class="eyebrow">Gallery</span>' +
            '<h2 class="section-title">On the bench and in the box</h2></div>' +
            '<div class="grid grid-2">' + gallery + "</div></div>"
          : "");
    });
  }

  /* ---------------------------------------------- go */
  if (slot("hero"))      load("gallery").then(function (r) { heroSlides(r.filter(function (x) { return x.slot === "hero"; })); });
  if (slot("news"))      load("news").then(function (r) { render("news", r.slice(0, 1), newsHtml); });
  if (slot("pillars"))   load("gallery").then(function (r) { render("pillars", r.filter(function (x) { return x.slot === "pillar"; }), pillarHtml); });
  if (slot("sponsors"))  load("sponsors").then(function (r) { render("sponsors", r, sponsorHtml); });
  if (slot("bots"))      load("bots").then(function (r) { if(window.UCCRDirectory) r=r.filter(function(x){return !window.UCCRDirectory.isPlant(x.name);}); render("bots", r, botCardHtml); });
  if (slot("timeline"))  load("timeline").then(function (r) { render("timeline", r, timelineHtml); });
  if (slot("resources")) load("resources").then(function (r) { render("resources", r, resourceHtml); });
  renderBotPage();
})();
