"""Optional browser check. Requires Python Playwright and Chromium or --channel chrome."""
import argparse
import json
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# Run the actual injection hook. Measure text ranges, not the stretched flex rows.
INJECT = """
import { apply } from './index.js'
const rows = []
apply({ on(event, register) { if (event === 'webserver/index-inject') register(rows) } })
process.stdout.write(JSON.stringify(rows))
"""
MEASURE = """async () => {
  const root = document.querySelector('#rl-boot').shadowRoot
  const lines = ['.l1', '.l2 span:last-child', '.l3 b'].map(s => root.querySelector('.lockup ' + s))
  await document.fonts.ready
  if (![...document.fonts].some(f => f.family.includes('RL Montserrat') && f.status === 'loaded'))
    throw Error('The packaged typeface did not load')
  return lines.map(el => {
    const r = document.createRange()
    r.selectNodeContents(el)
    if (r.getClientRects().length !== 1 || !r.getBoundingClientRect().width)
      throw Error('Missing or wrapped wordmark: ' + el.textContent)
    return r.getBoundingClientRect().right
  })
}"""


def measure(browser, rows, scale, dark, still, screenshots):
    page = browser.new_page(
        viewport={"width": 960, "height": 640},
        device_scale_factor=scale,
        reduced_motion="reduce" if still else "no-preference",
        offline=True,
    )
    try:
        theme = "dark" if dark else "light"
        page.set_content("<html data-windows-titlebar><body" + (" data-ds-dark-theme" if dark else "") + "></body></html>")
        page.add_style_tag(content=rows[0]["text"])
        page.add_script_tag(content=rows[1]["text"])
        page.wait_for_selector("#rl-boot .b.lk .lockup", timeout=8000)
        page.evaluate("() => Promise.all(window.__rhineBoot.el.querySelector('.lockup').getAnimations({subtree:true}).map(a => a.finished))")
        edges = page.evaluate(MEASURE)
        error = max(edges) - min(edges)
        print(f"{theme} {scale:g}x  right edges {edges}  spread {error:.3f} CSS px")
        if screenshots:
            screenshots.mkdir(parents=True, exist_ok=True)
            page.locator("#rl-boot .lock").screenshot(path=screenshots / f"boot-{theme}-{scale:g}x.png")
        if error > 1:
            raise AssertionError(f"Boot wordmark is misaligned by {error:.3f} CSS px")
    finally:
        page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", help="Playwright Chromium channel, e.g. chrome or msedge")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    rows = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", INJECT], cwd=ROOT))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        for scale in (1, 1.25, 1.5, 2):
            for dark in (False, True):
                measure(browser, rows, scale, dark, scale != 1.5, args.screenshots)
        browser.close()
