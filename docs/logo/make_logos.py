"""Builds the Buildar logo kit (Block b mark) as SVG. Run: python3 docs/logo/make_logos.py
PNGs in png/, web/ and the Expo assets are rendered from these SVGs (any SVG renderer works)."""
from pathlib import Path

OUT = Path(__file__).parent / "svg"
OUT.mkdir(exist_ok=True)

PURPLE, ORANGE, YELLOW, WHITE = "#330072", "#EC5F0A", "#F3B33E", "#FFFFFF"

# The mark on a 256 grid: a column, a solid block with a window, and the next floor
# (the stage waiting for approval) being set on top.
BLOCK = "M160 56H208V88H160Z"
B = "M48 20H88V100H208V236H48Z M88 140H168V196H88Z"


def mark(b, block):
    return f'<path fill="{block}" d="{BLOCK}"/><path fill="{b}" fill-rule="evenodd" d="{B}"/>'


def svg(size, body, title="Buildar"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">'
            f"<title>{title}</title>{body}</svg>\n")


def placed(body, size, height):
    """The 256-grid mark centred on a size×size canvas, `height` px tall (mark is 216 units tall)."""
    k = height / 216
    c = size / 2
    return f'<g transform="translate({c} {c}) scale({k:.4f}) translate(-128 -128)">{body}</g>'


def tile(size, fill, radius=0):
    return f'<rect width="{size}" height="{size}" rx="{radius}" fill="{fill}"/>'


files = {
    # Marks on a transparent 256 canvas
    "buildar-symbol.svg": svg(256, mark(PURPLE, ORANGE)),                 # on light backgrounds
    "buildar-symbol-reversed.svg": svg(256, mark(WHITE, YELLOW)),         # on purple
    "buildar-symbol-purple.svg": svg(256, mark(PURPLE, PURPLE)),          # one colour
    "buildar-symbol-black.svg": svg(256, mark("#000000", "#000000")),
    "buildar-symbol-white.svg": svg(256, mark(WHITE, WHITE)),
    # App icon, full bleed: stores and launchers apply their own rounding
    "buildar-app-icon.svg": svg(1024, tile(1024, PURPLE) + placed(mark(WHITE, YELLOW), 1024, 560)),
    # Android adaptive icon layers: mark inside the 66% safe zone, background colour set in app.json
    "buildar-android-foreground.svg": svg(1024, placed(mark(WHITE, YELLOW), 1024, 440)),
    "buildar-android-monochrome.svg": svg(1024, placed(mark(WHITE, WHITE), 1024, 440)),
    # Browser tab and PWA: rounded tile so it holds on light and dark tabs
    "buildar-favicon.svg": svg(256, tile(256, PURPLE, 56) + placed(mark(WHITE, YELLOW), 256, 168)),
    "buildar-maskable.svg": svg(512, tile(512, PURPLE) + placed(mark(WHITE, YELLOW), 512, 220)),
}
# Lockups: mark + "buildar" in the system font (DESIGN UI5). Live text, so it renders in
# each platform's own font (SF on Apple, Segoe on Windows, Roboto on Android).
# shortcut: live <text>, outline it to paths once a brand font is chosen (DESIGN UI4).
FONT = '-apple-system, BlinkMacSystemFont, &quot;Segoe UI&quot;, Roboto, &quot;Helvetica Neue&quot;, Arial, sans-serif'


def lockup(b, block, text):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 0 856 256"><title>Buildar</title>{mark(b, block)}'
            f'<text x="268" y="236" fill="{text}" font-family="{FONT}" font-size="200" font-weight="700" '
            f'letter-spacing="-6" textLength="620" lengthAdjust="spacing">buildar</text></svg>\n')


# Tight crops (no padding) for app screens, where the wordmark is real text beside the mark.
tight = lambda body: (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="48 20 160 216"><title>Buildar</title>{body}</svg>\n')
files["buildar-symbol-tight.svg"] = tight(mark(PURPLE, ORANGE))
files["buildar-symbol-reversed-tight.svg"] = tight(mark(WHITE, YELLOW))
files["buildar-lockup.svg"] = lockup(PURPLE, ORANGE, PURPLE)
files["buildar-lockup-reversed.svg"] = lockup(WHITE, YELLOW, WHITE)

for name, content in files.items():
    (OUT / name).write_text(content)
print(f"wrote {len(files)} files to {OUT}")
