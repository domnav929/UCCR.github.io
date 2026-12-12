/* Private sign-in email editor for an existing member profile. */
window.UCCRMemberAccounts = (() => {
  async function mount(host, db, slug) {
    const section = document.createElement("section");
    section.className = "account-admin";
    section.innerHTML = `<form>
      <label class="f"><span class="f-label">Verified sign-in email</span>
        <input class="input" type="email" autocomplete="off" disabled>
        <span class="f-hint">Officers can see this email. Clear it and save to unlink the account.</span>
      </label>
      <button class="btn btn--ghost btn--sm" type="submit" disabled>Save sign-in email</button>
    </form><p class="f-hint" role="status">Loading sign-in email…</p>`;
    host.append(section);
    const form = section.querySelector("form");
    const email = section.querySelector("input");
    const button = section.querySelector("button");
    const status = section.querySelector("[role=status]");
    try {
      const result = await db.rpc("uccr_member_account_email",{p_slug:slug});
      if (result.error) throw result.error;
      email.value = result.data || "";
      email.disabled = button.disabled = false;
      status.textContent = "";
    } catch (error) {
      status.textContent = error.message || "Unable to load the sign-in email.";
      return;
    }
    form.addEventListener("submit",async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      status.textContent = "Saving…";
      try {
        const value = email.value.trim();
        const {error} = await db.rpc("uccr_link_member_account",{p_slug:slug,p_email:value});
        if (error) throw error;
        status.textContent = value ? "Sign-in email saved." : "Sign-in account unlinked.";
      } catch (error) {
        status.textContent = error.message || "Unable to save the sign-in email.";
      } finally {
        button.disabled = false;
      }
    });
  }
  return {mount};
})();
