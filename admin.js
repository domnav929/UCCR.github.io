/* =============================================================
   UCCR — site editor
   ============================================================= */
(function () {
  "use strict";

  var UCCR = window.UCCR || {};
  var db = UCCR.client;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------------------------------------------------
     What can be edited. Adding a section here is all it takes
     for it to appear as a tab with a working editor.
     --------------------------------------------------------- */
  var COLLECTIONS = [
    {
      key: "news",
      table: "news",
      label: "News",
      singular: "news post",
      desc: "The Latest News block on the homepage. The top published post is the one shown.",
      title: "title",
      sub: "body",
      image: "image_path",
      folder: "news",
      fields: [
        { name: "title", label: "Headline", type: "text", required: true },
        { name: "badge", label: "Small label above the headline", type: "text", placeholder: "Latest news" },
        { name: "body", label: "Body text", type: "textarea" },
        { name: "image_path", label: "Photo", type: "image" },
        { name: "link_url", label: "Button link (optional)", type: "text", placeholder: "pits.html" },
        { name: "link_label", label: "Button label", type: "text", placeholder: "The Pit" },
        { name: "is_published", label: "Show this on the site", type: "toggle" }
      ]
    },
    {
      key: "bots",
      table: "bots",
      label: "Robots",
      singular: "bot",
      desc: "Every machine on the roster. Each one gets its own page.",
      title: "name",
      sub: "summary",
      image: "image_path",
      folder: "bots",
      fields: [
        { name: "name", label: "Name", type: "text", required: true },
        { name: "slug", label: "Web address name", type: "text", required: true,
          hint: "Lowercase, no spaces. The page becomes bot.html?bot=this", auto: "name" },
        { name: "tag", label: "Small label", type: "text", placeholder: "12 lb · Vertical spinner" },
        { name: "summary", label: "One-line summary (roster card)", type: "text" },
        { name: "description", label: "Full description (bot page)", type: "textarea" },
        { name: "image_path", label: "Main photo", type: "image" },
        { name: "specs", label: "Specs", type: "kv",
          hint: "Shown as a list on the bot's page. Leave a row blank to drop it." },
        { name: "gallery", label: "Gallery photos", type: "medialist" },
        { name: "is_published", label: "Show this on the site", type: "toggle" }
      ]
    },
    {
      key: "timeline",
      table: "timeline",
      label: "Updates",
      singular: "update",
      desc: "The Recent Updates timeline on The Pit page.",
      title: "title",
      sub: "body",
      folder: "timeline",
      fields: [
        { name: "date_label", label: "When", type: "text", required: true, placeholder: "NHRL Worlds 2025" },
        { name: "title", label: "Headline", type: "text", required: true },
        { name: "body", label: "Body text", type: "textarea" },
        { name: "is_published", label: "Show this on the site", type: "toggle" }
      ]
    },
    {
      key: "resources",
      table: "resources",
      label: "Resources",
      singular: "resource",
      desc: "The members-only resources area. Only signed-in members can see these.",
      title: "title",
      sub: "description",
      folder: "resources",
      fields: [
        { name: "title", label: "Title", type: "text", required: true },
        { name: "description", label: "Description", type: "textarea" },
        { name: "icon", label: "Icon", type: "select", options: [
          ["fa-solid fa-screwdriver-wrench", "Tools"],
          ["fa-solid fa-flag-checkered", "Competition"],
          ["fa-solid fa-graduation-cap", "Training"],
          ["fa-solid fa-file-lines", "Document"],
          ["fa-solid fa-cube", "CAD"],
          ["fa-solid fa-bolt", "Electronics"],
          ["fa-solid fa-shield-halved", "Safety"],
          ["fa-solid fa-link", "Link"]
        ] },
        { name: "url", label: "Link (optional)", type: "text", placeholder: "https://..." },
        { name: "file_path", label: "Or upload a file", type: "file", bucket: "FILE_BUCKET" },
        { name: "is_published", label: "Show this to members", type: "toggle" }
      ]
    },
    {
      key: "gallery",
      table: "gallery",
      label: "Galleries",
      singular: "photo",
      desc: "Drop photos into an album, upload in one batch, and publish together. Captions are optional. Homepage images are managed separately.",
      title: "caption",
      sub: "alt",
      image: "image_path",
      folder: "gallery",
      fields: [
        { name: "slot", label: "Gallery / placement", type: "select", options: [
          ["hero", "Homepage hero (rotating)"],
          ["pillar", "Homepage three cards"],
          ["feature", "Not in use"]
        ] },
        { name: "image_path", label: "Photo", type: "image", required: true },
        { name: "title", label: "Card heading (optional)", type: "text", hint: "Used by the homepage mission cards only" },
        { name: "caption", label: "Caption (optional)", type: "text" },
        { name: "alt", label: "Description for screen readers (optional)", type: "text" },
        { name: "is_published", label: "Show this on the site", type: "toggle" }
      ]
    },
    {
      key: "sponsors",
      table: "sponsors",
      label: "Sponsors",
      singular: "sponsor",
      desc: "Logos shown on the homepage and the Sponsor Us page. Logos look best as PNGs with a transparent or black background.",
      title: "name",
      sub: "url",
      image: "logo_path",
      folder: "sponsors",
      fields: [
        { name: "name", label: "Company name", type: "text", required: true },
        { name: "logo_path", label: "Logo", type: "image" },
        { name: "url", label: "Website (optional)", type: "text", placeholder: "https://..." },
        { name: "is_published", label: "Show this on the site", type: "toggle" }
      ]
    }
  ];

  // Explicit staging flag; legacy collections and production behavior remain unchanged.
  if (window.UCCR_RELEASE?.databaseV2 === true && window.UCCRCompetitionUI) {
    COLLECTIONS.push({key:"competitions",label:"Competitions",singular:"tournament",desc:"Review and publish internal Plants matches.",custom:true});
  }
  if(window.UCCR_RELEASE?.databaseV2===true){
    const bot=COLLECTIONS.find(c=>c.key==="bots");
    bot.noDelete=true;
    bot.fields.splice(3,0,
      {name:"competition_class",label:"Competition class",type:"select",options:[["","Not specified"],["plants","Plants"],["1lb","1 lb (non-Plants)"],["3lb","3 lb"],["12lb","12 lb"],["other","Other"]],nullable:true},
      {name:"roster_status",label:"Roster activity",type:"select",options:[["unconfirmed","Unconfirmed"],["active","Active"],["inactive","Inactive"]],hint:"Plants ranking activity comes from match dates. This field is for roster management."});
    COLLECTIONS.push({key:"members",table:"uccr_members",label:"Members",singular:"member",desc:"Public member profiles. Leave as a draft until consent and details are confirmed.",title:"name",sub:"membership_status",image:"image_path",folder:"members",noDelete:true,fields:[
      {name:"name",label:"Display name",type:"text",required:true},
      {name:"slug",label:"Profile URL name",type:"text",required:true,auto:"name",hint:"Permanent once created."},
      {name:"membership_status",label:"Membership status",type:"select",options:[["unconfirmed","Unconfirmed"],["current","Current"],["alumni","Alumni"]]},
      {name:"major",label:"Major (optional)",type:"text",nullable:true},
      {name:"graduation_year",label:"Graduation year (optional)",type:"number",nullable:true,min:1900,max:2200},
      {name:"bio",label:"Biography",type:"textarea"},
      {name:"image_path",label:"Profile photo",type:"image"},
      {name:"is_published",label:"Publish confirmed, consented profile",type:"toggle",default:false}
    ]});
    COLLECTIONS.push({key:"leadership",table:"uccr_leadership_terms",label:"Leadership",singular:"leadership term",desc:"Officer positions by academic year. These do not grant administrator access.",title:"position",sub:"academic_start_year",folder:"members",noDelete:true,fields:[
      {name:"member_id",label:"Member",type:"select",options:[["","Select a member"]],required:true},
      {name:"academic_start_year",label:"Academic start year",type:"number",min:1900,max:2200,required:true},
      {name:"position",label:"Officer position",type:"text",required:true},
      {name:"is_published",label:"Show this term publicly",type:"toggle",default:false}
    ]});
    COLLECTIONS.push({key:"builders",label:"Builder assignments",singular:"assignment",desc:"Manage links between member and robot IDs.",custom:true});
  }
  var state = { collection: COLLECTIONS[0], rows: [], editing: null, draft: {}, botFilters:{search:"",classFilter:"all",sort:"name",group:true}, gallery:"album:Club photos", extraAlbums:[], uploading:false, loadToken:0 };

  /* ---------------------------------------------------------- helpers */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function slugify(s) {
    return String(s || "").toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }

  var toastTimer;
  function toast(msg, isError) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("is-open");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove("is-open"); }, 3200);
  }

  function confirmAsk(title, text, confirmLabel) {
    return new Promise(function (resolve) {
      var box = $("confirm");
      $("confirm-title").textContent = title;
      $("confirm-text").textContent = text;
      $("confirm-yes").textContent = confirmLabel || "Delete";
      box.classList.add("is-open");
      var done = function (v) {
        box.classList.remove("is-open");
        $("confirm-yes").onclick = null;
        $("confirm-no").onclick = null;
        resolve(v);
      };
      $("confirm-yes").onclick = function () { done(true); };
      $("confirm-no").onclick = function () { done(false); };
    });
  }

  function show(view) {
    ["view-setup", "view-login", "view-denied", "view-editor"].forEach(function (id) {
      $(id).classList.toggle("is-hidden", id !== view);
    });
  }

  /* Shrink big phone photos before upload — keeps the site fast and
     stays well inside the free storage allowance. */
  function shrink(file, maxSide) {
    return new Promise(function (resolve) {
      if (!/^image\//.test(file.type) || /svg/.test(file.type)) return resolve(file);
      var url = URL.createObjectURL(file);
      var im = new Image();
      im.onload = function () {
        var scale = Math.min(1, maxSide / Math.max(im.width, im.height));
        if (scale === 1 && file.size < 900000) { URL.revokeObjectURL(url); return resolve(file); }
        var c = document.createElement("canvas");
        c.width = Math.round(im.width * scale);
        c.height = Math.round(im.height * scale);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (blob) {
          URL.revokeObjectURL(url);
          resolve(blob && blob.size < file.size ? blob : file);
        }, "image/jpeg", 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      im.src = url;
    });
  }

  async function uploadTo(bucket, folder, file) {
    var payload = bucket === UCCR.MEDIA_BUCKET ? await shrink(file, 1600) : file;
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    if (payload !== file && bucket === UCCR.MEDIA_BUCKET) ext = "jpg";
    var base = slugify(file.name.replace(/\.[^.]+$/, "")) || "file";
    var path = folder + "/" + Date.now() + "-" + crypto.randomUUID().slice(0,8) + "-" + base + "." + ext;
    var res = await db.storage.from(bucket).upload(path, payload, { cacheControl: "31536000" });
    if (res.error) throw res.error;
    return path;
  }

  /* ---------------------------------------------------------- tabs */

  const teamKeys=["members","leadership","builders"];
  const isTeam=c=>teamKeys.includes(c.key);
  function activate(key){
    if(state.uploading||$("drawer").classList.contains("is-open"))return;
    const c=COLLECTIONS.find(x=>x.key===key);if(!c)return;
    state.collection=c;renderTabs();loadRows();
  }
  function renderTabs() {
    $("tabs").innerHTML = COLLECTIONS.filter(c=>!["leadership","builders"].includes(c.key)).map(function (c) {
      const selected=c.key==="members"?isTeam(state.collection):c.key===state.collection.key;
      return '<button class="tab'+(selected?" is-active":"")+'" type="button" data-key="'+c.key+'" aria-pressed="'+selected+'">'+esc(c.key==="members"?"Team":c.label)+'</button>';
    }).join("");
    const sub=$("team-tabs");sub.hidden=!isTeam(state.collection);
    sub.innerHTML=isTeam(state.collection)?[["members","Members"],["leadership","Leadership"],["builders","Builder assignments"]].map(([key,label])=>'<button type="button" class="tab'+(key===state.collection.key?" is-active":"")+'" data-key="'+key+'" aria-pressed="'+(key===state.collection.key)+'">'+label+'</button>').join(""):"";
  }

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest(".tab");
    if (!b) return;
    activate(b.dataset.key);
  });

  $("team-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(b)activate(b.dataset.key)});
  const options=(items,value)=>items.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===value?" selected":"")+'>'+esc(l)+'</option>').join("");
  function galleryOptions(){
    const groups=UCCRAdminLists.galleryGroups(state.rows);
    for(const key of state.extraAlbums)if(!groups.some(g=>g.key===key))groups.push({key,label:UCCRAdminLists.galleryLabel(key),rows:[]});
    return groups;
  }
  function refreshGalleryFields(){
    const field=state.collection.fields.find(f=>f.name==="slot");
    field.options=galleryOptions().map(g=>[g.key,g.label]);
  }
  function renderToolbar(){
    const host=$("list-tools"),c=state.collection;
    host.innerHTML="";host.hidden=!["bots","gallery"].includes(c.key);
    if(c.key==="bots"){
      const f=state.botFilters,classes=[...new Set(state.rows.map(UCCRAdminLists.botClass))].sort(UCCRAdminLists.compareClass);
      if(f.classFilter!=="all"&&!classes.includes(f.classFilter))f.classFilter="all";
      host.innerHTML='<div class="admin-filters"><label class="f">Search robots<input class="input" data-filter="search" type="search" placeholder="Name, class, tag…" value="'+esc(f.search)+'"></label><label class="f">Weight class<select class="input" data-filter="classFilter">'+options([["all","All classes"],...classes.map(k=>[k,UCCRAdminLists.label(k)])],f.classFilter)+'</select></label><label class="f">Sort<select class="input" data-filter="sort">'+options([["name","Name A–Z"],["name-desc","Name Z–A"],["site","Website order"]],f.sort)+'</select></label><label class="admin-group"><input type="checkbox" data-filter="group"'+(f.group?" checked":"")+'> Group by class</label></div><p class="f-hint" data-list-count></p>';
    }else if(c.key==="gallery"){
      const groups=galleryOptions();if(!groups.some(g=>g.key===state.gallery))state.gallery="album:Club photos";
      refreshGalleryFields();
      const selected=groups.find(g=>g.key===state.gallery),drafts=selected.rows.filter(r=>!r.is_published).length,album=state.gallery.startsWith("album:");
      host.innerHTML='<div class="gallery-picker">'+groups.map(g=>'<button type="button" class="gallery-choice'+(g.key===state.gallery?" selected":"")+'" data-gallery="'+esc(g.key)+'" aria-pressed="'+(g.key===state.gallery)+'">'+(g.rows[0]?.image_path?'<img src="'+esc(UCCR.mediaUrl(g.rows[0].image_path))+'" alt="">':'<span class="gallery-empty-thumb"><i class="fa-regular fa-images" aria-hidden="true"></i></span>')+'<span><strong>'+esc(g.label)+'</strong><small>'+g.rows.length+' photos · '+g.rows.filter(r=>!r.is_published).length+' drafts</small></span></button>').join("")+'</div><div class="gallery-tools"><label class="f">New album name<input class="input" data-album-name placeholder="e.g. Fall competition 2026"></label><button class="btn btn--ghost btn--sm" type="button" data-new-album>Create album</button></div>'+
        (state.gallery==="pillar"?'<p class="f-hint">Mission cards are individual homepage items. Use Add photo to configure a card.</p>':'<div class="gallery-drop" data-gallery-drop><i class="fa-regular fa-images" aria-hidden="true"></i><strong>Drop photos here</strong><span>or choose up to 100 JPEG, PNG, WebP, GIF or AVIF images</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple data-batch-files hidden><button class="btn btn--primary btn--sm" type="button" data-batch-upload>Choose photos</button><label class="admin-group"><input type="checkbox" data-upload-publish> Publish this batch immediately</label></div><div class="gallery-tools">'+(drafts?'<button class="btn btn--primary btn--sm" type="button" data-publish-album>Publish '+drafts+' draft photo'+(drafts===1?'':'s')+'</button>':'')+(album?'<a href="gallery.html" target="_blank" rel="noopener" class="btn btn--ghost btn--sm">View public gallery</a>':'')+'</div><p class="f-hint">'+(album?'No caption or title required. Drafts are hidden from the gallery page, but uploaded files live in a public media bucket.':'These images are used by the existing homepage or feature placement.')+'</p>')+'<p role="status" aria-live="polite" data-upload-status></p>';
    }
  }
  function handleFilter(e){const k=e.target.dataset.filter;if(!k||state.collection.key!=="bots")return;state.botFilters[k]=k==="group"?e.target.checked:e.target.value;renderRows();}
  $("list-tools").addEventListener("input",handleFilter);
  $("list-tools").addEventListener("change",handleFilter);
  $("list-tools").addEventListener("click",async e=>{
    if(state.collection.key!=="gallery"||state.uploading)return;
    const g=e.target.closest("[data-gallery]");if(g){state.gallery=g.dataset.gallery;renderToolbar();renderRows();return}
    if(e.target.closest("[data-new-album]")){
      try{const k=UCCRAdminLists.albumKey($("list-tools").querySelector("[data-album-name]").value);const existing=galleryOptions().find(g=>g.key.toLowerCase()===k.toLowerCase());state.gallery=existing?.key||k;if(!existing)state.extraAlbums.push(k);renderToolbar();renderRows();toast("Album selected. Add photos to save it.");}catch(err){toast(err.message,true)}
      return;
    }
    if(e.target.closest("[data-batch-upload]"))$("list-tools").querySelector("[data-batch-files]").click();
    if(e.target.closest("[data-publish-album]")){
      const slot=state.gallery;
      const ids=state.rows.filter(r=>r.slot===slot&&!r.is_published).map(r=>r.id);
      if(!ids.length)return;
      if(!await confirmAsk("Publish "+ids.length+" photos?","All selected album drafts will become visible on the site."))return;
      if(state.collection.key!=="gallery"||state.gallery!==slot||state.uploading)return;
      state.uploading=true; $("add-new").disabled=true;
      $("list-tools").querySelectorAll("button,input").forEach(x=>x.disabled=true);
      let done=0,failed="";
      try{
        for(let i=0;i<ids.length;i+=100){
          const batch=ids.slice(i,i+100);
          const res=await db.from("gallery").update({is_published:true}).eq("slot",slot).in("id",batch).select("id");
          if(res.error)throw Error(res.error.message);
          const actual=new Set((res.data||[]).map(r=>r.id));done+=batch.filter(id=>actual.has(id)).length;
          if(batch.some(id=>!actual.has(id)))throw Error("Some rows were not confirmed; refresh before retrying.");
        }
      }catch(err){failed=err.message||"Publish failed";}
      finally{state.uploading=false;$("add-new").disabled=false;await loadRows();}
      toast(done+" photos published."+(failed?" "+failed:""),!!failed);
    }
  });
  async function processGalleryFiles(inputFiles){
    if(state.collection.key!=="gallery"||state.uploading||state.gallery==="pillar")return;
    const files=Array.from(inputFiles||[]);
    if(!files.length)return;
    if(files.length>100)return toast("Select at most 100 images per batch.",true);
    if(files.some(f=>!/^image\/(?:jpeg|png|webp|gif|avif)$/i.test(f.type)))return toast("Use JPEG, PNG, WebP, GIF or AVIF image files.",true);
    if(files.some(f=>f.size>25*1024*1024))return toast("Each selected image must be 25 MB or smaller.",true);
    const slot=state.gallery,publish=Boolean($("list-tools").querySelector("[data-upload-publish]")?.checked);
    state.uploading=true;$("add-new").disabled=true;
    const controls=$("list-tools").querySelectorAll("button,input");controls.forEach(x=>x.disabled=true);
    const status=$("list-tools").querySelector("[data-upload-status]");let saved=0;const errors=[];
    let order=Math.max(-1,...state.rows.map(r=>Number(r.sort_order)||0))+1;
    try{
      for(const file of files){
        status.textContent="Uploading "+(saved+errors.length+1)+" of "+files.length+" · "+file.name;
        try{
          const path=await uploadTo(UCCR.MEDIA_BUCKET,"gallery",file);
          const res=await db.from("gallery").insert({slot,image_path:path,title:null,caption:"",alt:"",is_published:publish,sort_order:order++}).select("id");
          if(res.error||!Array.isArray(res.data)||res.data.length!==1)throw Error(res.error?.message||"No confirmed record");
          saved++;
        }catch(err){errors.push(file.name+": "+(err.message||"Upload failed"))}
      }
    }finally{state.uploading=false;$("add-new").disabled=false;await loadRows();}
    const output=$("list-tools").querySelector("[data-upload-status]");
    if(output)output.textContent=saved+" of "+files.length+" photos "+(publish?"published.":"saved as drafts.")+(errors.length?" Failed: "+errors.join("; "):"");
    toast(saved+" photos "+(publish?"published":"saved")+(errors.length?"; "+errors.length+" failed.":"."),errors.length>0);
  }
  $("list-tools").addEventListener("change",e=>{if(e.target.matches("[data-batch-files]"))processGalleryFiles(e.target.files)});
  $("list-tools").addEventListener("dragover",e=>{
    const zone=e.target.closest("[data-gallery-drop]");if(!zone)return;
    e.preventDefault();if(!state.uploading)zone.classList.add("dragging");
  });
  $("list-tools").addEventListener("dragleave",e=>{const zone=e.target.closest("[data-gallery-drop]");if(zone&&!zone.contains(e.relatedTarget))zone.classList.remove("dragging")});
  $("list-tools").addEventListener("drop",e=>{
    const zone=e.target.closest("[data-gallery-drop]");if(!zone)return;
    e.preventDefault();zone.classList.remove("dragging");processGalleryFiles(e.dataTransfer.files);
  });

  /* ---------------------------------------------------------- list */

  async function loadRows() {
    var c = state.collection;
    const token=++state.loadToken;
    $("list-tools").hidden=true;$("list-tools").innerHTML="";
    $("panel-title").textContent = c.label;
    $("panel-desc").textContent = c.desc;
    $("add-new").hidden = Boolean(c.custom);
    if(c.custom){state.rows=[];await (c.key==="builders"?window.UCCRBuilderUI:window.UCCRCompetitionUI).mount($("records"),db);return;}
    $("add-new").textContent = "Add " + c.singular;
    $("records").innerHTML = '<div class="empty">Loading…</div>';

    if(c.key==="leadership"){
      try{
        const members=await window.UCCRBuilderUI.all(db,"uccr_members","id,name,slug","id");
        if(state.collection!==c)return;
        c.fields.find(f=>f.name==="member_id").options=[["","Select a member"],...members.sort((a,b)=>a.name.localeCompare(b.name)).map(m=>[m.id,m.name+" · "+m.slug])];
      }catch(err){if(state.collection===c)$("records").textContent=err.message;return;}
    }
    let res;
    try{res={data:await window.UCCRBuilderUI.all(db,c.table,"*","id")};res.data.sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)||String(a.id).localeCompare(String(b.id)));}catch(err){res={error:err};}
    if(state.collection!==c||token!==state.loadToken)return;
    if (res.error) {
      $("records").innerHTML = '<div class="notice">' + esc(res.error.message) + "</div>";
      return;
    }
    state.rows = res.data || [];
    renderToolbar();renderRows();
  }

  function renderRows() {
    var c = state.collection;
    const groups=c.key==="bots"?UCCRAdminLists.botList(state.rows,state.botFilters):c.key==="gallery"?galleryOptions().filter(g=>g.key===state.gallery):[{key:"all",label:"",rows:state.rows}];
    const count=groups.reduce((n,g)=>n+g.rows.length,0);const counter=$("list-tools").querySelector("[data-list-count]");if(counter)counter.textContent=count+" of "+state.rows.length+" robots";
    const reorder=c.key!=="bots"||(state.botFilters.sort==="site"&&!state.botFilters.group&&state.botFilters.classFilter==="all"&&!state.botFilters.search.trim());
    if (!count) {
      $("records").innerHTML =
        '<div class="empty">'+(state.rows.length&&c.key==="bots"?"No robots match these filters.":"Nothing here yet. Use Add "+esc(c.singular)+" to add an item.")+"</div>";
      return;
    }

    $("records").innerHTML = groups.map(g=>(c.key==="bots"&&state.botFilters.group?'<h3 class="admin-group-title">'+esc(g.label)+' <span>'+g.rows.length+'</span></h3>':c.key==="gallery"?'<h3 class="admin-group-title">'+esc(g.label)+' <span>'+g.rows.length+'</span></h3>':"")+g.rows.map(function (r, i) {
      var img = c.image && r[c.image] ? UCCR.mediaUrl(r[c.image]) : "";
      var thumb = img
        ? '<img src="' + esc(img) + '" alt="" />'
        : '<i class="fa-regular fa-image" aria-hidden="true"></i>';
      var live = r.is_published
        ? '<span class="pill pill--live">Live</span>'
        : '<span class="pill pill--draft">Draft</span>';
      return (
        '<article class="record" data-id="' + esc(r.id) + '">' +
        '<div class="record-thumb">' + thumb + "</div>" +
        "<div><div class=\"record-title\">" + esc(r[c.title] || (c.key==="gallery"?r.image_path?.split("/").pop():"") || "(untitled)") + live+(c.key==="bots"?'<span class="class-label">'+esc(UCCRAdminLists.label(UCCRAdminLists.botClass(r)))+'</span>':"") + "</div>" +
        '<div class="record-sub">' + esc(c.key==="leadership"?String(r.academic_start_year)+"–"+String(r.academic_start_year+1)+" · "+(c.fields.find(f=>f.name==="member_id").options.find(o=>o[0]===r.member_id)?.[1]||"Member not listed"):r[c.sub] || "") + "</div></div>" +
        '<div class="record-actions">' +
        (reorder?('<button class="icon-btn" type="button" data-act="up" ' + (i === 0 ? "disabled" : "") + ' aria-label="Move up"><i class="fa-solid fa-arrow-up"></i></button>' +
        '<button class="icon-btn" type="button" data-act="down" ' + (i === g.rows.length - 1 ? "disabled" : "") + ' aria-label="Move down"><i class="fa-solid fa-arrow-down"></i></button>'):"") +
        '<button class="icon-btn" type="button" data-act="edit" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>' +
        (c.noDelete?"":'<button class="icon-btn icon-btn--danger" type="button" data-act="del" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>') +
        "</div></article>"
      );
    }).join("")).join("");
  }

  $("records").addEventListener("click", async function (e) {
    if(state.collection.custom||state.uploading)return;
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var id = btn.closest(".record").dataset.id;
    var idx = state.rows.findIndex(function (r) { return String(r.id) === id; });
    var row = state.rows[idx];
    var act = btn.dataset.act;

    if (act === "edit") return openDrawer(row);

    if (act === "del") {
      if(state.collection.noDelete)return toast("Unpublish or archive this record instead.",true);
      var ok = await confirmAsk(
        "Delete this " + state.collection.singular + "?",
        "“" + (row[state.collection.title] || "Untitled") + "” will be removed from the site. This cannot be undone.");
      if (!ok) return;
      var res = await db.from(state.collection.table).delete().eq("id", row.id);
      if (res.error) return toast(res.error.message, true);
      state.rows.splice(idx, 1);
      renderRows();
      return toast("Deleted.");
    }

    if(!["up","down"].includes(act))return;
    const collection=state.collection;
    if(collection.key==="bots"&&(state.botFilters.sort!=="site"||state.botFilters.group||state.botFilters.classFilter!=="all"||state.botFilters.search.trim()))return;
    const ordered=collection.key==="gallery"?state.rows.filter(r=>(r.slot||"feature")===state.gallery):[...state.rows];
    const pos=ordered.findIndex(r=>r.id===row.id),next=pos+(act==="up"?-1:1);
    if(next<0||next>=ordered.length)return;
    [ordered[pos],ordered[next]]=[ordered[next],ordered[pos]];
    state.uploading=true;$("add-new").disabled=true;
    try{
      const results=await Promise.all(ordered.map((r,i)=>db.from(collection.table).update({sort_order:i}).eq("id",r.id).select("id")));
      if(results.some(r=>r.error||r.data?.length!==1))throw Error("One or more order updates failed; reload the actual order.");
      toast("Order saved.");
    }catch(err){toast(err.message,true)}
    finally{state.uploading=false;$("add-new").disabled=false;await loadRows();}

  });

  /* ---------------------------------------------------------- drawer */

  function fieldHtml(f, value) {
    var id = "f_" + f.name;
    var hint = f.hint ? '<span class="f-hint">' + esc(f.hint) + "</span>" : "";

    if (f.type === "toggle") {
      return '<label class="toggle"><input type="checkbox" id="' + id + '" data-field="' + f.name + '"' +
        (value === false ? "" : " checked") + ' /><span>' + esc(f.label) + "</span></label>";
    }

    if(f.type==="number")return '<label class="f"><span class="f-label">'+esc(f.label)+'</span><input class="input" type="number" min="'+esc(f.min??0)+'" max="'+esc(f.max??9999)+'" id="'+id+'" data-field="'+f.name+'" value="'+esc(value??"")+'"></label>';
    if (f.type === "select") {
      return '<div class="f"><span class="f-label">' + esc(f.label) + "</span>" +
        '<select class="input" id="' + id + '" data-field="' + f.name + '">' +
        f.options.map(function (o) {
          return '<option value="' + esc(o[0]) + '"' + (o[0] === (value??"") ? " selected" : "") + ">" + esc(o[1]) + "</option>";
        }).join("") + "</select>" + hint + "</div>";
    }

    if (f.type === "textarea") {
      return '<div class="f"><label class="f-label" for="' + id + '">' + esc(f.label) + "</label>" +
        '<textarea class="input" id="' + id + '" data-field="' + f.name + '">' + esc(value || "") + "</textarea>" + hint + "</div>";
    }

    if (f.type === "image" || f.type === "file") {
      var preview = value && f.type === "image"
        ? '<img src="' + esc(UCCR.mediaUrl(value)) + '" alt="" />'
        : (value ? '<i class="fa-solid fa-paperclip"></i>' : '<i class="fa-regular fa-image"></i>');
      return '<div class="f"><span class="f-label">' + esc(f.label) + "</span>" +
        '<div class="picker" data-picker="' + f.name + '" data-bucket="' + (f.bucket || "MEDIA_BUCKET") + '">' +
        '<div class="picker-preview">' + preview + "</div>" +
        '<div class="picker-actions">' +
        '<input type="file" accept="' + (f.type === "image" ? "image/*" : "*/*") + '" />' +
        '<button class="btn btn--ghost btn--sm" type="button" data-pick>' + (value ? "Replace" : "Choose file") + "</button>" +
        (value ? '<button class="btn btn--ghost btn--sm" type="button" data-clear>Remove</button>' : "") +
        '<span class="f-hint" data-name>' + esc(value ? String(value).split("/").pop() : "No file yet") + "</span>" +
        "</div></div>" + hint + "</div>";
    }

    if (f.type === "kv") {
      var pairs = Array.isArray(value) && value.length ? value : [{ key: "", value: "" }];
      return '<div class="f"><span class="f-label">' + esc(f.label) + "</span>" +
        '<div class="rows" data-kv="' + f.name + '">' +
        pairs.map(kvRow).join("") + "</div>" +
        '<button class="btn btn--ghost btn--sm" type="button" data-kv-add="' + f.name + '">Add row</button>' +
        hint + "</div>";
    }

    if (f.type === "medialist") {
      var items = Array.isArray(value) ? value : [];
      return '<div class="f"><span class="f-label">' + esc(f.label) + "</span>" +
        '<div class="rows" data-media="' + f.name + '">' +
        items.map(mediaRow).join("") + "</div>" +
        '<input type="file" accept="image/*" data-media-input="' + f.name + '" style="display:none" />' +
        '<button class="btn btn--ghost btn--sm" type="button" data-media-add="' + f.name + '">Add photo</button>' +
        hint + "</div>";
    }

    return '<div class="f"><label class="f-label" for="' + id + '">' + esc(f.label) + "</label>" +
      '<input class="input" type="text" id="' + id + '" data-field="' + f.name + '" value="' + esc(value || "") +
      '" placeholder="' + esc(f.placeholder || "") + '" />' + hint + "</div>";
  }

  function kvRow(p) {
    return '<div class="row-item">' +
      '<input class="input" data-kv-key placeholder="Weight class" value="' + esc(p.key || "") + '" />' +
      '<input class="input" data-kv-val placeholder="12 lb" value="' + esc(p.value || "") + '" />' +
      '<button class="icon-btn icon-btn--danger" type="button" data-row-del aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>' +
      "</div>";
  }

  function mediaRow(g) {
    return '<div class="row-item row-item--media" data-path="' + esc(g.path || "") + '">' +
      '<div class="row-thumb"><img src="' + esc(UCCR.mediaUrl(g.path)) + '" alt="" /></div>' +
      '<input class="input" data-media-alt placeholder="Describe the photo" value="' + esc(g.alt || "") + '" />' +
      '<button class="icon-btn icon-btn--danger" type="button" data-row-del aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>' +
      "</div>";
  }

  function openDrawer(row) {
    var c = state.collection;
    if(state.uploading)return;
    if(c.key==="gallery")refreshGalleryFields();
    state.editing = row || null;
    state.draft = {};

    $("drawer-title").textContent = (row ? "Edit " : "New ") + c.singular;
    $("drawer-body").innerHTML = c.fields.map(function (f) {
      var v = row ? row[f.name] : (c.key==="gallery"&&f.name==="slot"?state.gallery:c.key==="gallery"&&f.name==="is_published"?false:(f.type === "toggle" ? (f.default??true) : (f.type === "select" ? f.options[0][0] : "")));
      return fieldHtml(f, v);
    }).join("");

    if(row){const slug=$("drawer-body").querySelector('[data-field="slug"]');if(slug){slug.dataset.touched="1";if(window.UCCR_RELEASE?.databaseV2===true)slug.readOnly=true;}}
    $("scrim").classList.add("is-open");
    $("drawer").classList.add("is-open");
    var first = $("drawer-body").querySelector("input, textarea, select");
    if (first) first.focus();
  }

  function closeDrawer() {
    $("scrim").classList.remove("is-open");
    $("drawer").classList.remove("is-open");
    state.editing = null;
  }

  $("drawer-close").onclick = closeDrawer;
  $("drawer-cancel").onclick = closeDrawer;
  $("scrim").onclick = closeDrawer;
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("drawer").classList.contains("is-open")) closeDrawer();
  });

  /* drawer interactions: file pickers, repeatable rows */
  $("drawer-body").addEventListener("click", async function (e) {
    var t = e.target;

    var pick = t.closest("[data-pick]");
    if (pick) return pick.closest(".picker").querySelector('input[type="file"]').click();

    var clear = t.closest("[data-clear]");
    if (clear) {
      var picker = clear.closest(".picker");
      picker.dataset.value = "";
      state.draft[picker.dataset.picker] = null;
      picker.querySelector(".picker-preview").innerHTML = '<i class="fa-regular fa-image"></i>';
      picker.querySelector("[data-name]").textContent = "No file yet";
      clear.remove();
      return;
    }

    var kvAdd = t.closest("[data-kv-add]");
    if (kvAdd) {
      var host = $("drawer-body").querySelector('[data-kv="' + kvAdd.dataset.kvAdd + '"]');
      host.insertAdjacentHTML("beforeend", kvRow({}));
      return;
    }

    var mediaAdd = t.closest("[data-media-add]");
    if (mediaAdd) {
      return $("drawer-body")
        .querySelector('[data-media-input="' + mediaAdd.dataset.mediaAdd + '"]').click();
    }

    var del = t.closest("[data-row-del]");
    if (del) return del.closest(".row-item").remove();
  });

  $("drawer-body").addEventListener("change", async function (e) {
    var input = e.target;
    if (input.type !== "file" || !input.files || !input.files[0]) return;
    var file = input.files[0];

    var picker = input.closest(".picker");
    if (picker) {
      var bucket = UCCR[picker.dataset.bucket] || UCCR.MEDIA_BUCKET;
      picker.querySelector("[data-name]").textContent = "Uploading…";
      try {
        var path = await uploadTo(bucket, state.collection.folder, file);
        state.draft[picker.dataset.picker] = path;
        picker.querySelector(".picker-preview").innerHTML =
          bucket === UCCR.MEDIA_BUCKET
            ? '<img src="' + esc(UCCR.mediaUrl(path)) + '" alt="" />'
            : '<i class="fa-solid fa-paperclip"></i>';
        picker.querySelector("[data-name]").textContent = path.split("/").pop();
        toast("Uploaded.");
      } catch (err) {
        picker.querySelector("[data-name]").textContent = "Upload failed";
        toast(err.message || "Upload failed", true);
      }
      input.value = "";
      return;
    }

    var listName = input.dataset.mediaInput;
    if (listName) {
      try {
        var p = await uploadTo(UCCR.MEDIA_BUCKET, state.collection.folder, file);
        $("drawer-body").querySelector('[data-media="' + listName + '"]')
          .insertAdjacentHTML("beforeend", mediaRow({ path: p, alt: "" }));
        toast("Uploaded.");
      } catch (err) {
        toast(err.message || "Upload failed", true);
      }
      input.value = "";
    }
  });

  /* auto-fill slug from name */
  $("drawer-body").addEventListener("input", function (e) {
    var f = e.target.dataset.field;
    if (!f) return;
    var auto = state.collection.fields.filter(function (x) { return x.auto === f; })[0];
    if (!auto) return;
    var target = $("drawer-body").querySelector('[data-field="' + auto.name + '"]');
    if (target && !target.dataset.touched) target.value = slugify(e.target.value);
  });
  $("drawer-body").addEventListener("input", function (e) {
    if (e.target.dataset.field && state.collection.fields.some(function (x) { return x.auto && x.name === e.target.dataset.field; })) {
      e.target.dataset.touched = "1";
    }
  });

  function collect() {
    var c = state.collection;
    var out = {};
    c.fields.forEach(function (f) {
      if (f.type === "image" || f.type === "file") {
        var picker = $("drawer-body").querySelector('[data-picker="' + f.name + '"]');
        if (Object.prototype.hasOwnProperty.call(state.draft, f.name)) out[f.name] = state.draft[f.name];
        else if (state.editing) out[f.name] = state.editing[f.name];
        else out[f.name] = null;
        if (picker && picker.dataset.value === "") out[f.name] = out[f.name] || null;
        return;
      }
      if (f.type === "kv") {
        out[f.name] = Array.prototype.map.call(
          $("drawer-body").querySelectorAll('[data-kv="' + f.name + '"] .row-item'),
          function (r) {
            return { key: r.querySelector("[data-kv-key]").value.trim(),
                     value: r.querySelector("[data-kv-val]").value.trim() };
          }).filter(function (p) { return p.key || p.value; });
        return;
      }
      if (f.type === "medialist") {
        out[f.name] = Array.prototype.map.call(
          $("drawer-body").querySelectorAll('[data-media="' + f.name + '"] .row-item'),
          function (r) {
            return { path: r.dataset.path, alt: r.querySelector("[data-media-alt]").value.trim() };
          });
        return;
      }
      var el = $("drawer-body").querySelector('[data-field="' + f.name + '"]');
      if (!el) return;
      out[f.name] = f.type === "toggle" ? el.checked : f.type==="number" ? (el.value.trim()===""?null:Number(el.value)) : f.nullable&&el.value.trim()==="" ? null : el.value.trim();
    });
    return out;
  }

  $("drawer-save").onclick = async function () {
    var c = state.collection;
    var data = collect();

    var missing = c.fields.filter(function (f) {
      return f.required && !String(data[f.name] || "").trim();
    });
    if (missing.length) return toast("Please fill in: " + missing[0].label, true);

    const invalid=c.fields.find(f=>f.type==="number"&&data[f.name]!==null&&(!Number.isInteger(data[f.name])||data[f.name]<f.min||data[f.name]>f.max));
    if(invalid)return toast("Invalid "+invalid.label,true);
    if (data.slug && !state.editing) data.slug = slugify(data.slug);

    var btn = $("drawer-save");
    btn.disabled = true;
    btn.textContent = "Saving…";

    var res;
    if (state.editing) {
      res = await db.from(c.table).update(data).eq("id", state.editing.id).select();
    } else {
      data.sort_order = Math.max(-1,...state.rows.map(r=>Number(r.sort_order)||0))+1;
      res = await db.from(c.table).insert(data).select();
    }

    btn.disabled = false;
    btn.textContent = "Save";

    if (res.error || !Array.isArray(res.data) || res.data.length!==1) return toast(res.error?.message||"No confirmed save response.", true);
    if(c.key==="gallery")state.gallery=data.slot;
    closeDrawer();
    toast("Saved. Refresh the site to see it.");
    loadRows();
  };

  $("add-new").onclick = function () { openDrawer(null); };

  /* ---------------------------------------------------------- auth */

  $("login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var msg = $("login-message");
    var btn = $("login-submit");
    msg.textContent = "";
    msg.classList.remove("is-error");
    btn.disabled = true;
    btn.textContent = "Signing in…";

    var fd = new FormData(e.target);
    var res = await db.auth.signInWithPassword({
      email: String(fd.get("email") || "").trim(),
      password: String(fd.get("password") || "")
    });

    btn.disabled = false;
    btn.textContent = "Sign in";

    if (res.error) {
      msg.textContent = res.error.message;
      msg.classList.add("is-error");
      return;
    }
    boot();
  });

  async function signOut() {
    await db.auth.signOut();
    show("view-login");
  }
  $("logout").onclick = signOut;
  $("denied-logout").onclick = signOut;

  async function boot() {
    if (!UCCR.configured || !db) return show("view-setup");

    var session = (await db.auth.getSession()).data.session;
    if (!session) return show("view-login");

    var isAdmin = await db.rpc("is_site_admin");
    if (isAdmin.error || !isAdmin.data) {
      $("denied-email").textContent = "Signed in as " + (session.user.email || "");
      return show("view-denied");
    }

    $("who").textContent = session.user.email || "";
    show("view-editor");
    renderTabs();
    loadRows();
  }

  boot();
})();
