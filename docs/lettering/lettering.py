"""Draws the site's headings on the scene's pixel grid, with snow settled on top.

Run `python3 docs/lettering/lettering.py "Projects"` to print the SVG for a
heading, then paste it into the <h1>. Add a letter to GLYPHS if it is missing.
Letters are drawn on a coarse grid (row 0 = capital height, row 9 = baseline),
then doubled with Scale2x, which rounds the corners. One SVG unit is one scene pixel.
"""
import sys

BLANK = 0
GLYPHS = {
    'T': (0, 'XXXXXXXX XXXXXXXX ...XX... ...XX... ...XX... ...XX... ...XX... ...XX... ...XX... ...XX...'),
    'S': (0, '.XXXXXX. XXXXXXXX XX....XX XX...... XXXXXXX. .XXXXXXX ......XX XX....XX XXXXXXXX .XXXXXX.'),
    'P': (0, 'XXXXXXX. XXXXXXXX XX....XX XX....XX XX....XX XXXXXXXX XXXXXXX. XX...... XX...... XX......'),
    'a': (3, '.XXXXX. .XXXXXX .....XX .XXXXXX XX...XX XXXXXXX .XXXXXX'),
    'c': (3, '.XXXXX XXXXXX XX.... XX.... XX.... XXXXXX .XXXXX'),
    'e': (3, '.XXXXX. XXXXXXX XX...XX XXXXXXX XX..... XXXXXXX .XXXXX.'),
    'h': (0, 'XX..... XX..... XX..... XXXXXX. XXXXXXX XX...XX XX...XX XX...XX XX...XX XX...XX'),
    'i': (0, 'XX XX .. XX XX XX XX XX XX XX'),
    'j': (0, '..XX ..XX .... ..XX ..XX ..XX ..XX ..XX ..XX ..XX ..XX XXXX XXX.'),
    'n': (3, 'XXXXXX. XXXXXXX XX...XX XX...XX XX...XX XX...XX XX...XX'),
    'o': (3, '.XXXXX. XXXXXXX XX...XX XX...XX XX...XX XXXXXXX .XXXXX.'),
    'r': (3, 'XXXXX XXXXX XX... XX... XX... XX... XX...'),
    's': (3, '.XXXXX XXXXXX XX.... XXXXXX ....XX XXXXXX XXXXX.'),
    't': (1, '.XX.. .XX.. XXXXX XXXXX .XX.. .XX.. .XX.. .XXXX ..XXX'),
    'v': (3, 'XX....XX XX....XX XX....XX .XX..XX. .XX..XX. ..XXXX.. ...XX...'),
    'w': (3, 'XX..XX..XX XX..XX..XX XX..XX..XX XX..XX..XX XX.XXXX.XX XXXXXXXXXX .XXX..XXX.'),
    'y': (3, 'XX....XX XX....XX XX....XX .XX..XX. .XX..XX. ..XXXX.. ...XXX.. ...XX... .XXXX... .XXX....'),
    "'": (0, 'XX XX .X X.'),
}
KERN = {'Ta': -1, 'oj': -2}


def word_pixels(word):
    cells, x = set(), 0
    for i, ch in enumerate(word):
        top, rows = GLYPHS[ch]
        rows = rows.split()
        x += KERN.get(word[i - 1:i + 1], 0) if i else 0
        cells |= {(x + c, top + r) for r, row in enumerate(rows) for c, v in enumerate(row) if v == 'X'}
        x += len(rows[0]) + 1
    fine = set()
    for cy in range(-1, 14):
        for cx in range(-1, x + 1):
            p, a, b, c, d = ((cx + i, cy + j) in cells for i, j in ((0, 0), (0, -1), (1, 0), (-1, 0), (0, 1)))
            q = (a if c == a and c != d and a != b else p, b if a == b and a != c and b != d else p,
                 c if d == c and d != b and c != a else p, d if b == d and b != a and d != c else p)
            fine |= {(cx * 2 + k % 2, cy * 2 + k // 2) for k in range(4) if q[k]}
    return fine, (x - 1) * 2


def snow_pixels(ink):
    """Snow lies on every upward-facing ledge: deeper mid-ledge, thin at the ends."""
    snow = set()
    ledges = sorted((x, y) for x, y in ink if (x, y - 1) not in ink)
    for x, y in ledges:
        # Skip ledges tucked under an overhang: no snow falls there.
        if any((x, y - k) in ink for k in range(2, 20)):
            continue
        left = right = 0
        while (x - left - 1, y) in ink and (x - left - 1, y - 1) not in ink: left += 1
        while (x + right + 1, y) in ink and (x + right + 1, y - 1) not in ink: right += 1
        snow.add((x, y - 1))
        if left > 1 and right > 1 and (x * 7 + y) % 11 < 8: snow.add((x, y - 2))
        if (x * 5 + y * 3) % 7 < 3 and (x, y + 1) in ink: snow.add((x, y))
    return snow


def path(pixels):
    out = []
    for y in sorted({p[1] for p in pixels}):
        xs = sorted(x for x, yy in pixels if yy == y)
        start = prev = xs[0]
        for x in xs[1:] + [None]:
            if x != prev + 1 if x is not None else True:
                out.append(f'M{start} {y}h{prev - start + 1}v1h-{prev - start + 1}z')
                start = x
            prev = x
    return ''.join(out)


def svg(word):
    ink, w = word_pixels(word)
    snow = snow_pixels(ink)
    return (f'<svg class="lettering" style="--w: {w}" viewBox="0 -2 {w} 28" aria-hidden="true">'
            f'<path class="ink" d="{path(ink - snow)}" /><path class="snow" d="{path(snow)}" /></svg>')


if __name__ == '__main__':
    for word in ' '.join(sys.argv[1:]).split():
        print(svg(word))
