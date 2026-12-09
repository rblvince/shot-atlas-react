// "Fuori fuoco": the 404 frame. Same 160x90 size and palette as the atlas frames
// (webapp-express/art/frames.px.js): a night street with the lens focused on nothing.
// Build: node <pxl>/bin/pxl.js build art/fuori-fuoco.px.js --out art/out --share 4
pal({
  k: "#14121c", n: "#1f1d33", N: "#33325a", v: "#55507e",
  o: "#c4703a", s: "#e8b04a", S: "#f6d88a", w: "#f1ead8",
  b: "#8ab4f8", y: "#cfe2ff", r: "#d4574a", R: "#7a2e2e",
  C: "#262f48", c: "#3b4a6b",
})

const W = 160, H = 90

// Ordered-dither threshold (Bayer 4x4) in (0, 1): a pixel is painted when its fade is above it.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16

// A soft round shape: solid inside, then a dithered fade over `fade` pixels. rx/ry make it oval.
function soft(c, cx, cy, rx, ry, key, fade = 3) {
  const r = Math.min(rx, ry)
  for (let y = Math.floor(cy - ry - fade); y <= cy + ry + fade; y++) {
    for (let x = Math.floor(cx - rx - fade); x <= cx + rx + fade; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) * r
      if (d <= r || (d <= r + fade && bayer(x, y) < (r + fade - d) / fade)) c.px(x, y, key)
    }
  }
}

// A light far behind the focus plane: a wide dim halo, a body, a bright core.
function bokeh(c, x, y, r, edge, mid, core) {
  soft(c, x, y, r, r, edge, 3)
  soft(c, x, y, r - 1.5, r - 1.5, mid, 1.5)
  if (r > 4) soft(c, x, y, r - 4, r - 4, core, 2)
}

// A figure the lens never found: no outline, only soft masses fading into the dark.
function blurredFigure(c, x, y) {
  soft(c, x, y - 26, 9, 26, "N", 4)
  soft(c, x, y - 28, 5, 20, "c", 3)
  soft(c, x, y - 57, 5, 6, "N", 3)
  soft(c, x, y - 57, 3, 4, "v", 2)
}

// A light's reflection on the wet street: a vertical streak that fades downwards.
function reflection(c, x, w, key) {
  for (let y = 64; y < H; y++) {
    for (let dx = 0; dx < w; dx++) {
      if (bayer(x + dx, y) < 0.55 * (1 - (y - 64) / (H - 64))) c.px(x + dx, y, key)
    }
  }
}

scene("fuori-fuoco", { w: W, h: H, bg: "n" },
  (c) => {
    c.grad(0, 0, W, 64, "kn")
    c.rect(0, 64, W, 26, "k")
    // street lamps and windows, far away and out of focus
    bokeh(c, 18, 20, 9, "o", "s", "S")
    bokeh(c, 52, 34, 6, "R", "r", "S")
    bokeh(c, 128, 16, 11, "o", "s", "S")
    bokeh(c, 146, 44, 7, "c", "b", "y")
    bokeh(c, 98, 8, 5, "o", "s", "S")
    bokeh(c, 34, 52, 4, "c", "b", "y")
    bokeh(c, 112, 50, 5, "R", "r", "S")
    blurredFigure(c, 78, 84)
    // their reflections on the wet street
    reflection(c, 14, 9, "o")
    reflection(c, 124, 10, "o")
    reflection(c, 143, 6, "c")
    reflection(c, 50, 4, "R")
  },
)
