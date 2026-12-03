# Local V2 preview
Default release-config.js remains disabled. In a **local checkout only**, replace its contents with:

```js
window.UCCR_RELEASE=Object.freeze({databaseV2:true,environment:"staging",supabaseUrl:"https://wbxlizkygiyckmlrjkjh.supabase.co",supabaseKey:"YOUR_STAGING_PUBLISHABLE_KEY"});
```
Use the development project's publishable key, not a service-role or secret key. Serve through localhost or 127.0.0.1. V2 rejects other hosts/projects and missing keys instead of falling back to production. Do not commit this local override. The default legacy configuration still uses the original website database; do not test legacy admin writes against it. Historical matches are still drafts, so empty staging rankings are expected. Preview data must be explicitly reviewed/published in staging only, with synthetic members. A separate owner-reviewed production configuration is required at release.
