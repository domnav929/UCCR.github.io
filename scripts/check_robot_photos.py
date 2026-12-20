"""Check robot photos on the published site or a local preview.

One-time setup: python -m pip install playwright && python -m playwright install chromium
Run: python scripts/check_robot_photos.py [base_url]
"""

import argparse
import sys
from urllib.parse import urljoin

from playwright.sync_api import Error, sync_playwright


# Wait for the dynamic lists so a blank page cannot count as a passing check.
PAGES = {
    "pits.html": (
        "#plants-roster .plant-card, #plants-roster .directory-empty",
        ".bot-card, .plant-card",
    ),
    "members.html": ("#member-directory .member-card", "#member-directory .member-robot"),
    "plants-rankings.html": (".leader-controls", ".rank-robot-cell"),
}

# Robot covers can replace a failed image with a fallback, and then with a
# placeholder. Remember the URL before the site's error handler changes the DOM.
CAPTURE = """
window.failedRobotPhotos = new Map();
document.addEventListener('error', event => {
    const img = event.target;
    if (img.matches?.('img[data-robot-cover]')) {
        window.failedRobotPhotos.set(img.alt, img.currentSrc || img.src);
    }
}, true);
"""

INSPECT = """
async cards => Promise.all(cards.map(async card => {
    const label = card.querySelector('h3, [data-robot], .bot-card-body h2')?.textContent
        || card.querySelector('img')?.alt || card.textContent.trim();
    const image = card.querySelector('img');
    if (image) {
        image.loading = 'eager';
        // The first failure may switch the same element to a fallback URL.
        for (let attempt = 0; attempt < 2 && image.isConnected; attempt++) {
            const src = image.src;
            try {
                let timer;
                try {
                    await Promise.race([
                        image.decode(),
                        new Promise((_, reject) => {
                            timer = setTimeout(() => reject(new Error('Image timed out')), 20000);
                        })
                    ]);
                } finally {
                    clearTimeout(timer);
                }
                if (image.naturalWidth > 0) return {status: 'loaded'};
            } catch {}
            await new Promise(resolve => setTimeout(resolve, 0));
            if (image.src === src) break;
        }
        return {status: 'failed', label: image.alt || label, url: image.currentSrc || image.src};
    }
    const placeholder = card.querySelector('.robot-photo-placeholder');
    if (placeholder?.textContent.trim() === 'Photo unavailable') {
        const name = placeholder.getAttribute('aria-label')?.replace(/^No photo available for /, '');
        return {status: 'failed', label: name || label, url: window.failedRobotPhotos.get(name)};
    }
    return {status: 'unassigned'};
}))
"""


def check_page(page, url, path):
    ready, cards = PAGES[path]
    response = page.goto(url, wait_until="domcontentloaded")
    if not response or not response.ok:
        raise RuntimeError(f"Page returned {response.status if response else 'no response'}")
    page.locator(ready).first.wait_for(state="attached")
    if path == "plants-rankings.html":
        page.locator('button[data-scope="all"]').click()
        page.locator('button[data-scope="all"][aria-pressed="true"]').wait_for()
    page.locator(cards).first.wait_for(state="attached")
    entries = page.locator(cards).evaluate_all(INSPECT)
    loaded = sum(entry["status"] == "loaded" for entry in entries)
    pending = sum(entry["status"] == "unassigned" for entry in entries)
    broken = [entry for entry in entries if entry["status"] == "failed"]
    print(f"{path}: {loaded} loaded, {pending} without a photo, {len(broken)} failed")
    for entry in broken:
        print(f"  {entry['label']} — {entry.get('url') or 'photo unavailable'}")
    return loaded > 0 and not broken


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base_url", nargs="?", default="https://uccombatrobotics.com/")
    parser.add_argument("--chromium", help="Use an existing Chromium executable")
    args = parser.parse_args()
    passed = True
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for path in PAGES:
            page = browser.new_page()
            page.add_init_script(CAPTURE)
            try:
                if not check_page(page, urljoin(args.base_url.rstrip("/") + "/", path), path):
                    passed = False
            except (Error, RuntimeError) as exc:
                print(f"{path}: {exc}", file=sys.stderr)
                passed = False
            finally:
                page.close()
        browser.close()
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
