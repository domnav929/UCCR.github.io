# Setting up the UCCR site editor

You only do this once. Budget about 20 minutes.

After this, adding news, swapping photos, adding a bot to The Pit, or
adding a resource is done at **`/admin.html`** on the live site — no code,
no GitHub, no re-uploading files.

---

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) and sign up (the free plan is
   all this needs).
2. **New project.** Name it something like `uccr-website`.
3. Pick a database password and **write it down somewhere safe** — you will
   not be shown it again. It is not the password you log into the editor
   with; it is a break-glass credential for the database itself.
4. Choose the region closest to Cincinnati (`us-east-1`).
5. Wait a couple of minutes while it builds.

## 2. Create the tables

1. In the project, open **SQL Editor** in the left sidebar.
2. Open `supabase/schema.sql` from this repo, copy the whole file, paste it
   in, and hit **Run**. It should say "Success".
3. Do the same with `supabase/seed.sql`. That loads everything currently on
   the site into the database, so the editor opens with real content
   instead of empty forms.

## 3. Connect the website to it

1. In Supabase, go to **Project Settings → API**.
2. Copy the **Project URL** and the **anon / public** key.
3. Open `supabase-client.js` in this repo and paste them in:

   ```js
   const SUPABASE_URL = "https://yourproject.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOi...";
   ```

4. Commit and push. GitHub Pages will redeploy in a minute or two.

> The anon key is meant to be public — it ships inside the web page by
> design. What anyone can actually read or change is decided by the
> security rules in `schema.sql`, not by keeping this key secret.

## 4. Make yourself an officer

1. In Supabase, go to **Authentication → Users → Add user**, and create an
   account with your `@mail.uc.edu` email and a password. Tick
   "Auto Confirm User" so you do not have to wait for a verification email.
2. Go to **Table Editor → `site_admins`**. There is one placeholder row
   (`CHANGE-ME@mail.uc.edu`). Edit it to your email, or delete it and
   insert a new row with your address.
3. Visit `yoursite.com/admin.html` and sign in. You should land in the
   editor.

To add another officer later: create their user under Authentication, then
add their email as a row in `site_admins`. To remove someone, delete their
row — their account survives but they lose editing rights immediately.

## 5. Stop the project going to sleep

Supabase pauses free projects after **one week with no traffic**. Over
summer break that would take the site's news, photos and roster offline
until someone woke it up.

`.github/workflows/keep-supabase-awake.yml` prevents that by pinging the
database every three days. Turn it on:

1. On GitHub, go to this repo → **Settings → Secrets and variables →
   Actions → Variables**.
2. **New repository variable**: `SUPABASE_URL` = your project URL.
3. **New repository variable**: `SUPABASE_ANON_KEY` = your anon key.
4. Go to the **Actions** tab, pick "Keep Supabase awake", and hit **Run
   workflow** once to check it comes back green.


## 6. Back up the database now and then

The free plan does **not** take automatic backups. If someone deletes every
news post, there is no restore button.

Two cheap habits cover this:

- `supabase/seed.sql` in this repo is a known-good starting state. Re-running
  it always rebuilds a working site.
- Once a term, in Supabase go to **Table Editor**, open each table and use
  **Export → CSV**. Drop the files somewhere the club keeps records. Five
  minutes, and it means a bad afternoon is recoverable.

---

## What happens if the database is down anyway

Every public page ships with its content already written into the HTML.
The database only *replaces* that content once it answers. So if Supabase
is paused, slow, or not set up yet, visitors still see a complete, correct
website — just without whatever was added most recently.

The one exception is an individual bot page (`bot.html?bot=...`), which has
nothing to fall back on. The Pit roster itself still works.

---

## Where things live

| What | Where |
| --- | --- |
| News, bots, updates, resources, sponsors, photos | Supabase tables |
| Uploaded photos | Supabase Storage, `media` bucket (public) |
| Uploaded member files | Supabase Storage, `resource-files` bucket (members only) |
| Original site photos | still in `images/` in this repo |
| Page layout and styling | `base.css`, `home.css`, `page.css` in this repo |

Photos uploaded through the editor are automatically shrunk to 1600px and
recompressed before they are stored, so nobody can accidentally put a 20 MB
phone photo on the homepage.

## Everyday use

- **Add news** → Editor → News → Add news post. The top published post is
  the one the homepage shows.
- **Swap a homepage photo** → Editor → Photos. `hero` photos rotate at the
  top; `pillar` photos are the three cards under the mission statement.
- **Add a bot** → Editor → The Pit — bots. Fill in the name; the web
  address fills itself in. It appears on The Pit immediately.
- **Add a resource** → Editor → Resources. Either link somewhere or upload
  a file. Only signed-in members can see these.
- **Reorder anything** → the up/down arrows on each row.
- **Hide something without deleting it** → untick "Show this on the site".
  It stays in the editor marked *Draft*.
