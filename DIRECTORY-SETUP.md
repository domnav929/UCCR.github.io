# UCCR directory and brand refresh — draft integration

This branch uses the existing website layout and existing Glicko-2 prototype. No production database or workflows are changed.

## Branding

Palette from the 2026–27 style sheet: #000000, #212121, #696969, #871621, #E00122, #FFFFFF. Orbitron (900 for major headings) is loaded from Google Fonts. Manrope is an open fallback for Neulis Sans. The provided Neulis download is labeled personal-use-only; obtain a public web embedding license before deploying the supplied font files. Set licensed @font-face rules for normal and italic 600 once available. Existing logos are retained.

## Members

Populate members-data.js with verified, consented public profiles. No emails, login IDs or private member records. Example shape (illustrative only, not a real member):

```js
window.UCCR_MEMBERS = [{
  id: "unique-public-slug",
  name: "Public display name",
  role: "Optional club role",
  bio: "Optional public bio",
  published: true,
  bots: [
    { type: "plants", name: "Exact canonical name from rankings" },
    { type: "site", slug: "Existing Supabase bot slug", name: "Robot display name" }
  ]
}];
```

A robot can have multiple members and a member can have multiple robots. The same registry drives links from members, active Plants cards, rankings profiles and existing bot detail pages. No member identities or ownerships have been guessed.

## Plants

The Pit's current Plants list is computed from the same engine and match dataset as the rankings. The six-calendar-month rule is applied at runtime; inactive Plants are not displayed on the current roster but remain in historical rankings. Existing non-Plants featured machines are retained because their competition activity is not in the Plants dataset. Existing Supabase bots matching known Plants names are filtered out of the featured section so there are no duplicate cards. No data is deleted. The source matches are preliminary; potential forfeits still require confirmation.

Next: verify actual current member roster and robot assignments, determine non-Plants activity, obtain licensed webfont, review on a local/preview checkout, then design a separate Supabase migration and administrator editor. Do not apply migrations or merge without the repository owner's review.
