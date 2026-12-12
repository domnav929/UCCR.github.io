/* Standalone tools use the same tabs and visual shell as the site editor. */
window.UCCRAdminNavigation = (() => {
  const header = document.querySelector("[data-admin-navigation]");
  if (!header) return {};
  const member = location.pathname.endsWith("/member-edit.html");
  const manage = !member && new URLSearchParams(location.search).has("manage");
  const current = member ? "members" : "competitions";
  const sections = [
    ["News", "news"], ["Robots", "bots"], ["Updates", "timeline"],
    ["Resources", "resources"], ["Galleries", "gallery"], ["Sponsors", "sponsors"],
    ["Competitions", "competitions"], ["Team", "members"]
  ];
  function show() {
    if (!header.hidden) return;
    header.innerHTML = `<div class="container">
    <div class="editor-bar">
      <a class="brand" href="admin.html"><span class="logo-mark"><img src="images/uccr.png" alt="UCCR site editor"></span></a>
      <a class="editor-title" href="admin.html">Site editor</a>
      <div class="editor-who">
        <strong data-admin-email></strong>
        <a class="btn btn--ghost btn--sm" href="tournament.html?manage">Live tournaments</a>
        <a class="btn btn--ghost btn--sm" href="index.html" target="_blank" rel="noopener">View site</a>
        <button type="button" class="btn btn--ghost btn--sm" data-admin-logout hidden>Sign out</button>
      </div>
    </div>
    <nav class="tabs" aria-label="Content sections">${sections.map(([label, key]) =>
      `<a class="tab${key === current ? " is-active" : ""}" href="admin.html?section=${key}">${label}</a>`
    ).join("")}</nav>
  </div>`;
    if (manage) {
      header.querySelector('[href="tournament.html?manage"]')
        .setAttribute("aria-current", "page");
      document.querySelector("[data-admin-subnav]").hidden = false;
      document.querySelector("[data-public-navigation]").hidden = true;
    }
    document.body.classList.add("site-editor-page");
    header.hidden = false;
  }
  if (manage) show();

  function setSession(db, user) {
    if (!user || (!manage&&!member)) return;
    show();
    header.querySelector("[data-admin-email]").textContent = user.email ?? "";
    const signOut = header.querySelector("[data-admin-logout]");
    signOut.hidden = false;
    signOut.addEventListener("click", async () => {
      const {error} = await db.auth.signOut();
      if (!error) location.assign("admin.html");
    });
  }
  return {setSession};
})();
