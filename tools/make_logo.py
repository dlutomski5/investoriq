"""Draw the InvestorIQ logo as plain SVG paths (no font needed to view it).

Writes:
  public/logo.svg        lockup for light backgrounds
  public/logo-white.svg  lockup for dark backgrounds
  public/logo-mark.svg   the mark alone, transparent
  public/favicon.svg     the mark on an ink tile (browser tabs)
  tools/logo_parts.json  path data that build.py inlines in the page header

The wordmark is set in Source Serif 4 (SIL Open Font License, public/fonts/OFL-source-serif-4.txt),
converted to outlines. Needs: pip install fonttools brotli uharfbuzz
"""
import json, math, pathlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

R = pathlib.Path(__file__).resolve().parent.parent
FONT = R / 'public/fonts/source-serif-4-latin-opsz-normal.woff2'
INK, ACCENT = '#13233A', '#2E7F6F'          # ink blue, verdigris
INK_DARK, ACCENT_DARK = '#E8EEF5', '#6CC0AC'

def words(text_runs, size, opsz):
    """Shape runs [(text, weight)] and return (svg path d, width, cap height) at `size` px, baseline y=0."""
    import io
    raw = TTFont(FONT); raw.flavor = None
    bio = io.BytesIO(); raw.save(bio); blob = bio.getvalue()
    x, ds = 0.0, []
    cap = None
    for text, wght in text_runs:
        tt = TTFont(FONT)
        inst = instantiateVariableFont(tt, {'wght': wght, 'opsz': opsz})
        upem = inst['head'].unitsPerEm
        cap = inst['OS/2'].sCapHeight * size / upem
        gs = inst.getGlyphSet()
        face = hb.Face(blob)
        font = hb.Font(face)
        font.set_variations({'wght': wght, 'opsz': opsz})
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf, {'kern': True, 'liga': True})
        order = inst.getGlyphOrder()
        s = size / upem
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            name = order[info.codepoint]
            pen = SVGPathPen(gs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
            gs[name].draw(TransformPen(pen, (s, 0, 0, -s, x + pos.x_offset * s, -pos.y_offset * s)))
            ds.append(pen.getCommands())
            x += pos.x_advance * s
    return ' '.join(d for d in ds if d), x, cap

def mark_parts(cx, cy, r, stroke):
    """The Q of IQ: a ring with its tail, holding three rising bars (growth, year after year)."""
    ring = f'M{cx - r:.2f} {cy:.2f}a{r} {r} 0 1 0 {2 * r:.2f} 0a{r} {r} 0 1 0 {-2 * r:.2f} 0'
    # a typographic Q tail: crosses the bottom of the bowl and sweeps out to the right
    t0 = (cx + 0.12 * r, cy + 0.72 * r)
    t1 = (cx + 1.08 * r, cy + 1.22 * r)
    tail = f'M{t0[0]:.2f} {t0[1]:.2f}L{t1[0]:.2f} {t1[1]:.2f}'
    bw, gap, base = 0.20 * r, 0.10 * r, cy + 0.36 * r
    heights = (0.34 * r, 0.56 * r, 0.82 * r)
    x0 = cx - (3 * bw + 2 * gap) / 2 - 0.06 * r
    bars = ''.join(f'<rect x="{x0 + i * (bw + gap):.2f}" y="{base - h:.2f}" width="{bw:.2f}" height="{h:.2f}" rx="{bw * 0.18:.2f}"/>'
                   for i, h in enumerate(heights))
    return ring, tail, bars, stroke

# ---- lockup geometry: mark 48 px tall, wordmark cap height matched to the ring's inner size ----
SIZE, OPSZ = 40, 40
d_inv, w_inv, cap = words([('Investor', 430)], SIZE, OPSZ)
d_iq, w_iq, _ = words([('IQ', 640)], SIZE, OPSZ)
H = 48
ring, tail, bars, sw = mark_parts(21, 23, 16, 4)
gapx = 14
tx = 44 + gapx
base = 23 + cap / 2                      # centre the capitals on the ring
W = tx + w_inv + 1 + w_iq + 2
parts = {
    'viewBox': f'0 0 {W:.1f} {H}', 'width': round(W, 1), 'height': H,
    'ring': ring, 'tail': tail, 'bars': bars, 'stroke': sw,
    'investor': d_inv, 'iq': d_iq,
    'investor_transform': f'translate({tx:.2f} {base:.2f})',
    'iq_transform': f'translate({tx + w_inv + 1:.2f} {base:.2f})',
}
(R / 'tools/logo_parts.json').write_text(json.dumps(parts, indent=1))

def lockup(ink, accent, title='InvestorIQ'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{parts["viewBox"]}" width="{parts["width"]}" height="{H}" role="img" aria-label="{title}">'
            f'<title>{title}</title>'
            f'<path d="{ring}" fill="none" stroke="{ink}" stroke-width="{sw}"/>'
            f'<path d="{tail}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
            f'<g fill="{accent}">{bars}</g>'
            f'<path transform="{parts["investor_transform"]}" d="{d_inv}" fill="{ink}"/>'
            f'<path transform="{parts["iq_transform"]}" d="{d_iq}" fill="{ink}"/></svg>\n')

def mark(ink, accent, tile=None, pad=0):
    r2, t2, b2, s2 = mark_parts(30, 30, 20, 5.4)
    bg = f'<rect width="64" height="64" rx="14" fill="{tile}"/>' if tile else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">{bg}'
            f'<path d="{r2}" fill="none" stroke="{ink}" stroke-width="{s2}"/>'
            f'<path d="{t2}" fill="none" stroke="{ink}" stroke-width="{s2}" stroke-linecap="round"/>'
            f'<g fill="{accent}">{b2}</g></svg>\n')

(R / 'public/logo.svg').write_text(lockup(INK, ACCENT))
(R / 'public/logo-white.svg').write_text(lockup(INK_DARK, ACCENT_DARK))
(R / 'public/logo-mark.svg').write_text(mark(INK, ACCENT))
(R / 'public/favicon.svg').write_text(mark('#FFFFFF', ACCENT_DARK, tile=INK))
print('LOGO OK', parts['viewBox'])
