/* Keep the crop controls and the public image on the same positioning rules. */
window.UCCRSitePhotoFrame = (() => {
  const defaults = { x: 50, y: 50, zoom: 1 };
  const limits = { x: [0, 100], y: [0, 100], zoom: [1, 4] };

  function normalized(frame) {
    return Object.fromEntries(Object.entries(limits).map(([key, [min, max]]) => {
      const value = frame?.[key];
      return [key, Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : defaults[key]];
    }));
  }

  function properties(framing) {
    const desktop = normalized(framing?.desktop);
    const mobile = normalized(framing?.mobile || framing?.desktop);
    return [["", desktop], ["-mobile", mobile]].flatMap(([suffix, frame])=>[
      ["--site-photo-x"+suffix,frame.x+"%"],
      ["--site-photo-y"+suffix,frame.y+"%"],
      ["--site-photo-zoom"+suffix,frame.zoom]
    ]);
  }

  function apply(image, framing) {
    image.dataset.siteFramed = "";
    for (const [key,value] of properties(framing)) image.style.setProperty(key,value);
  }

  function attributes(framing) {
    return ' data-site-framed style="'+properties(framing).map(([key,value])=>key+":"+value).join(";")+'"';
  }

  async function edit({ key, label, src, framing }) {
    const robotCover = key === "robot-cover";
    const responsiveCrop = key === "home-news";
    const saved = { desktop: normalized(framing?.desktop) };
    if (responsiveCrop) saved.mobile = normalized(framing?.mobile || framing?.desktop);

    const dialog = document.createElement("dialog");
    dialog.className = "site-photo-dialog";
    dialog.setAttribute("aria-labelledby", "site-photo-frame-title");
    dialog.innerHTML = `<form method="dialog">
      <h2 id="site-photo-frame-title"></h2>
      <label${robotCover?" hidden":""}>Preview size
        <select class="input" data-frame-device>
          <option value="desktop">Desktop</option>
          <option value="mobile">Mobile</option>
        </select>
      </label>
      <div class="site-photo-frame-preview"><img alt=""></div>
      <p class="f-hint" data-frame-size></p>
      <div class="site-photo-frame-controls">
        <label>Zoom <input type="range" min="1" max="4" step=".02" data-frame-field="zoom"></label>
        <label>Horizontal position <input type="range" min="0" max="100" data-frame-field="x"></label>
        <label>Vertical position <input type="range" min="0" max="100" data-frame-field="y"></label>
      </div>
      <div class="portrait-actions">
        <button class="btn btn--ghost" type="button" data-frame-reset>Reset crop</button>
        <button class="btn btn--ghost" value="cancel">Cancel</button>
        <button class="btn btn--primary" value="use" disabled>Use this framing</button>
      </div>
    </form>
    ${robotCover?"":'<iframe title="Page layout measurement" sandbox="allow-same-origin" tabindex="-1" aria-hidden="true"></iframe>'}`;
    dialog.querySelector("h2").textContent = "Frame photo · " + label;
    const preview = dialog.querySelector(".site-photo-frame-preview");
    const image = preview.querySelector("img");
    const layout = dialog.querySelector("iframe");
    const device = dialog.querySelector("[data-frame-device]");
    const size = dialog.querySelector("[data-frame-size]");
    const use = dialog.querySelector('button[value="use"]');
    const fields = [...dialog.querySelectorAll("[data-frame-field]")];
    const desktopWidth = innerWidth > 900 ? innerWidth : 1440;
    const mobileWidth = innerWidth <= 900 ? innerWidth : 390;
    const current = () => responsiveCrop ? device.value : "desktop";
    if (innerWidth <= 900) device.value = "mobile";
    image.addEventListener("load", () => { use.disabled = false; }, {once:true});
    image.addEventListener("error", () => { image.alt = "This photo could not be loaded."; }, {once:true});
    if (src) image.src = src;

    function draw() {
      apply(image, { desktop: saved[current()] });
    }

    function measure() {
      if(robotCover){
        preview.style.aspectRatio="var(--robot-cover-ratio)";
        size.textContent="3:2 frame used in The Pit and on robot profiles";
        return;
      }
      const width = device.value === "mobile" ? mobileWidth : desktopWidth;
      layout.style.width = width + "px";
      preview.style.aspectRatio = responsiveCrop
        ? "var(--site-photo-news-" + device.value + ")"
        : "var(--site-photo-landscape)";
      const target = layout.contentDocument?.querySelector('[data-site-photo="' + key + '"]');
      const box = target?.getBoundingClientRect();
      if (box?.width && box.height) {
        preview.style.width = box.width + "px";
        size.textContent = Math.round(box.width) + " × " + Math.round(box.height) + " px on the page";
      }
    }

    function sync() {
      for (const field of fields) field.value = saved[current()][field.dataset.frameField];
      measure();
      draw();
    }

    layout?.addEventListener("load", measure);
    device.addEventListener("change", sync);
    for (const field of fields) {
      field.addEventListener("input", () => {
        saved[current()][field.dataset.frameField] = Number(field.value);
        draw();
      });
    }
    dialog.querySelector("[data-frame-reset]").addEventListener("click", () => {
      saved[current()] = {...defaults};
      sync();
    });
    const closed = new Promise(resolve => dialog.addEventListener("close", resolve, {once:true}));
    if(layout)layout.src = key === "sponsor-pitch" ? "sponsor.html" : "index.html";
    document.body.append(dialog);
    sync();
    dialog.showModal();
    try {
      await closed;
      return dialog.returnValue === "use" ? saved : null;
    } finally {
      dialog.remove();
    }
  }

  return { apply, attributes, edit };
})();
