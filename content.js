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
  var v2=window.UCCR_RELEASE?.databaseV2===true;
  if (!UCCR || !UCCR.configured) { if(v2)for(const key of ["bots","bot"]){const el=document.querySelector('[data-uccr="'+key+'"]');if(el)el.textContent="Robot data unavailable.";} return; }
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
    const key = String(r.title).trim().toLowerCase();
    const placement = Object.hasOwn(mission, key) ? ' data-site-photo="pillar-' + key + '"' : "";
    return '<article class="pillar"><h3 class="pillar-heading">' + esc(r.title) + '</h3><div class="pillar-media"' + placement + '><img src="' + esc(img(r.image_path)) + '" alt="' + esc(r.alt) + '" loading="lazy" /></div><div class="pillar-body">' + esc(mission[key] || r.caption) + '</div></article>';
  }

  function placePhotos(targets, rows) {
    for (const [key, fallback] of targets) {
      const row = rows.find(photo => photo.slot === "site:" + key);
      const src = row && img(row.image_path);
      if (!src) continue;
      const replacement = new Image();
      replacement.alt = row.alt || "";
      if (row.site_framing) window.UCCRSitePhotoFrame.apply(replacement, row.site_framing);
      replacement.onload = () => {
        let target = document.querySelector('[data-site-photo="' + key + '"]');
        if (!target && key.startsWith("pillar-")) {
          const card = fallback.closest(".pillar");
          slot("pillars")?.append(card);
          target = fallback;
        }
        target?.replaceChildren(replacement);
      };
      replacement.src = src;
    }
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
      '<div class="bot-card-media">' + window.UCCRRobotRecords.cover(r) + '</div>' +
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

    (v2?UCCRSiteData.shared(db).then(d=>{
      const bot=[...d.botMap.values()].find(row=>row.slug===wanted)||d.botMap.get(d.resolveBot(wanted));
      return {data:bot?[bot]:[],shared:d};
    }):db.from("bots").select("*").eq("is_published",true).eq("slug", wanted).limit(1)).then(async function (res) {
      if(res.error)throw Error(res.error.message);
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

      var rank=res.shared?.result.rankings.find(b=>b.bot_id===r.id);
      var builders = res.shared?.owners(r.id) ?? [];
      var builderLinks = builders.map(function (member) {
        return '<a href="members.html?member=' + encodeURIComponent(member.slug) + '">' + esc(member.name) + '</a>';
      }).join(", ");
      if(rank){specs=(r.specs||[]).filter(s=>!window.UCCRRobotRecords?.recordSpec({specs:[s]})).map(s=>'<li><span class="spec-key">'+esc(s.key)+'</span><span class="spec-val">'+esc(s.value)+'</span></li>').join("");specs+='<li><span class="spec-key">Record</span><span class="spec-val">'+rank.w+'–'+rank.l+'</span></li>';}
      var storedRecord = !rank && window.UCCRRobotRecords && window.UCCRRobotRecords.record(r);
      if (storedRecord && !window.UCCRRobotRecords.recordSpec(r)) {
        specs += '<li><span class="spec-key">Record</span><span class="spec-val">' + esc(storedRecord) + '</span></li>';
      }

      const photos=new Map((r.gallery||[]).filter(photo=>photo.path&&!(v2&&photo.album_managed)).map(photo=>[img(photo.path),photo]));
      const tagged=v2&&window.UCCRProfileGallery ? await window.UCCRProfileGallery.load("bot",r.slug).catch(()=>[]) : [];
      for(const photo of tagged){
        const source=img(photo.image_path);
        photos.set(source,{...photos.get(source),albumPhotoId:photo.id,alt:photo.alt||photo.caption||photos.get(source)?.alt});
      }
      var gallery = [...photos].map(([src,photo]) => {
        const picture='<img src="' + esc(src) + '" alt="' + esc(photo.alt || (photo.albumPhotoId ? "View photo in the gallery" : "")) + '" loading="lazy" />';
        return photo.albumPhotoId
          ? '<a class="media" style="aspect-ratio: 3 / 2" href="'+esc(window.UCCRProfileGallery.photoLink(photo.albumPhotoId))+'">'+picture+'</a>'
          : '<div class="media" style="aspect-ratio: 3 / 2">'+picture+'</div>';
      }).join("");

      host.innerHTML =
        '<a class="back-link" href="pits.html">Back to the pit</a>' +
        '<div class="bot-hero"><div>' +
        (r.tag ? '<span class="tag">' + esc(r.tag) + "</span>" : "") +
        '<h1 class="display" style="font-size: clamp(2.4rem, 5.4vw, 4rem)">' + esc(r.name) + "</h1>" +
        (builderLinks ? '<p class="profile-links"><strong>Built by</strong> ' + builderLinks + "</p>" : "") +
        '<p class="lead">' + esc(r.description) + "</p>" +
        (rank?'<p><a href="plants-rankings.html#profile/'+encodeURIComponent(r.id)+'">View rankings and fight history</a></p>':'') +
        (specs ? '<ul class="spec-list">' + specs + "</ul>" : "") +
        "</div>" +
        '<div class="bot-hero-media">'+window.UCCRRobotRecords.cover(r,r.name,false)+'</div></div>' +
        (gallery
          ? '<div class="bot-gallery"><div class="section-head" style="margin-top:56px">' +
            '<span class="eyebrow">Gallery</span>' +
            '<h2 class="section-title">On the bench and in the box</h2></div>' +
            '<div class="grid grid-2">' + gallery + "</div></div>"
          : "");
    }).catch(err=>{host.textContent="Robot profile unavailable. Refresh to retry.";console.warn("[UCCR]",err);});
  }

  /* ---------------------------------------------- go */
  const targets = [...document.querySelectorAll("[data-site-photo]")].map(el => [el.dataset.sitePhoto, el]);
  const gallery = slot("hero") || slot("pillars")
    ? query("gallery").eq("is_published", true).in("slot", ["hero", "pillar"]).then(warn("gallery"))
    : Promise.resolve([]);
  const galleryRender = gallery.then(rows => {
    if (slot("hero")) heroSlides(rows.filter(row => row.slot === "hero"));
    if (slot("pillars")) render("pillars", rows.filter(row => row.slot === "pillar"), pillarHtml);
  }).catch(error => console.warn("[UCCR] gallery:", error));
  if (slot("news"))      load("news").then(function (r) { render("news", r.slice(0, 1), newsHtml); });
  if (targets.length) {
    const placements = query("gallery").eq("is_published", true)
      .in("slot", targets.map(([key]) => "site:" + key)).order("id").then(warn("site photos"));
    Promise.all([placements, galleryRender]).then(([rows]) => placePhotos(targets, rows))
      .catch(error => console.warn("[UCCR] site photos:", error));
  }
  if (slot("sponsors")) {
    if (v2) query("sponsors").eq("is_published",true).then(function (result) {
      if (result.error) return warn("sponsors")(result);
      if (result.data.length) render("sponsors",result.data,sponsorHtml);
      else slot("sponsors").replaceChildren();
    });
    else load("sponsors").then(function (r) { render("sponsors", r, sponsorHtml); });
  }
  if (slot("bots")) { if(v2){const host=slot("bots");host.textContent="Loading robots…";UCCRSiteData.shared(db).then(d=>{const r=[...d.botMap.values()].filter(b=>UCCRSiteData.showInPit(b)&&b.competition_class!=="plants"&&!b.review_noncombat&&!["inactive","alumni"].includes(b.roster_status));if(r.length)render("bots",r,botCardHtml);else host.textContent="No published robots listed.";}).catch(()=>{host.textContent="Robot roster unavailable. Refresh to retry.";});}else load("bots").then(function(r){if(window.UCCRDirectory)r=r.filter(x=>!window.UCCRDirectory.isPlant(x.name));render("bots",r,botCardHtml);}); }
  if (slot("timeline"))  load("timeline").then(function (r) { render("timeline", r, timelineHtml); });
  if (slot("resources")) load("resources").then(function (r) { render("resources", r, resourceHtml); });
  renderBotPage();
})();
