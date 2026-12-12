/* =============================================================
   UCCR — Supabase connection
   -------------------------------------------------------------
   Paste your project's URL and public key below. Both come from
   the Supabase dashboard: Project Settings -> API Keys.

   The key is the PUBLIC one — labelled "publishable"
   (sb_publishable_...) on newer projects, or "anon / public" on
   older ones. Either works here.

   Never paste the "secret" or "service_role" key into this file.
   That one bypasses every security rule and must stay on a server.

   The public key is meant to be published — it is designed to sit
   in a web page. What anyone can actually read or change is decided
   by the security rules in supabase/schema.sql, not by this key.
   ============================================================= */

const LEGACY_SUPABASE_URL = "https://llglhuqhybukamkpjthb.supabase.co";
const LEGACY_SUPABASE_ANON_KEY = "sb_publishable_-sPBZsHkaQZveoMf6YxfMg_MG6JGthy";

// V2 staging mode cannot fall back to production.
const release = window.UCCR_RELEASE || {};
const stageOK = release.databaseV2 === true && release.environment === "staging" && ["localhost","127.0.0.1","[::1]"].includes(location.hostname) && release.supabaseUrl === "https://wbxlizkygiyckmlrjkjh.supabase.co" && typeof release.supabaseKey === "string" && release.supabaseKey.startsWith("sb_publishable_");
const SUPABASE_URL = release.databaseV2 === true ? (stageOK?release.supabaseUrl:"YOUR_PROJECT") : LEGACY_SUPABASE_URL;
const SUPABASE_ANON_KEY = release.databaseV2 === true ? (stageOK?release.supabaseKey:"YOUR_SUPABASE") : LEGACY_SUPABASE_ANON_KEY;
window.UCCR = (function () {
  const configured =
    SUPABASE_URL.indexOf("YOUR_PROJECT") === -1 &&
    SUPABASE_ANON_KEY.indexOf("YOUR_SUPABASE") === -1;

  let client = null;
  if (configured && typeof supabase !== "undefined" && supabase.createClient) {
    try {
      client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (err) {
      console.warn("[UCCR] Could not create the Supabase client:", err);
    }
  }

  /* Turn a stored image reference into something a browser can load.
     - full URLs are used as-is
     - anything starting with "images/" is a file already in this repo
     - everything else lives in the Supabase "media" bucket        */
  function mediaUrl(path) {
    if (!path) return "";
    if (path.startsWith("member-drafts/")) return "";
    if (/^https?:\/\//i.test(path) || path.indexOf("data:") === 0) return path;
    if (path.indexOf("images/") === 0) return path;
    const bucket = path.startsWith("member-edits/") ? "member-profile-photos" : "media";
    return (
      SUPABASE_URL + "/storage/v1/object/public/" + bucket + "/" +
      path.split("/").map(encodeURIComponent).join("/")
    );
  }

  return {
    url: SUPABASE_URL,
    client: client,
    configured: configured && Boolean(client),
    mediaUrl: mediaUrl,
    MEDIA_BUCKET: "media",
    FILE_BUCKET: "resource-files",
  };
})();

/* Kept for the older login pages that referenced this name. */
window.uccrSupabase = window.UCCR.client;
