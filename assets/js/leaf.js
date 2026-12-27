// A leaf with one side vein per paper. Fine veins grow by space colonisation;
// pointing at the leaf, or focusing a label, warms that area like an attention map.
(() => {
  const box = document.getElementById("leaf");
  if (!box) return;
  const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
  const links = [...box.querySelectorAll("a")];
  const letters = [...document.querySelectorAll(".name .w > span")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = links.length, STOPS = [[0, 42, 40, 150], [.3, 42, 80, 216], [.55, 34, 188, 198], [.78, 255, 207, 51], [1, 255, 96, 56]];
  const LUT = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 1;
    while (k < STOPS.length - 1 && STOPS[k][0] < t) k++;
    const a = STOPS[k - 1], b = STOPS[k], f = (t - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) LUT[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
  }
  let W, H, dpr, tall, L, half, outline, veins, steps, ink, inkCtx, laterals, heat, goal, gw, gh, img, small, smallCtx, raf = 0, step = 0, used = false, spots = [], centres;

  // u runs from stem to tip, v across; v = 1 is the leaf edge
  const width = u => Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .85) * (1 - .25 * u);
  const place = (u, y) => {
    const bend = Math.sin(u * Math.PI) * .05 * half * 2 - .02 * half;
    return tall ? [W / 2 + y + bend, H * .95 - u * L] : [(W - L) / 2 + u * L, H / 2 + y + bend];
  };
  const at = (u, v) => place(u, v * width(u) * half);

  function build() {
    const r = box.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    tall = W < 760; L = tall ? H * .9 : W * .9; half = tall ? W * .3 : H / 2 - 42;
    cv.width = W * dpr; cv.height = H * dpr;
    ink = document.createElement("canvas"); ink.width = cv.width; ink.height = cv.height;
    inkCtx = ink.getContext("2d"); inkCtx.scale(dpr, dpr); inkCtx.strokeStyle = "#fff"; inkCtx.lineCap = "round";
    outline = new Path2D();
    for (let i = 0; i <= 80; i++) outline.lineTo(...at(i / 80, -1));
    for (let i = 80; i >= 0; i--) outline.lineTo(...at(i / 80, 1));
    outline.closePath();

    laterals = links.map((_, i) => {
      const side = i % 2 ? 1 : -1, u0 = .07 + i * (.7 / (N - 1)), pts = [];
      for (let k = 0; k <= 26; k++) { const t = k / 26; pts.push(at(u0 + .15 * Math.pow(t, 1.25), side * t * .985)); }
      return pts;
    });
    box.classList.add("on");
    links.forEach((a, i) => {
      const [x, y] = laterals[i][26], w = a.offsetWidth, h = a.offsetHeight, up = i % 2 === 0;
      let lx = tall ? (up ? x - w + 4 : x - 4) : x - w / 2, ly = tall ? y - h - 2 : (up ? y - h - 3 : y + 3);
      a.style.left = Math.max(4, Math.min(W - w - 4, lx)) + "px"; a.style.top = Math.max(0, Math.min(H - h, ly)) + "px";
    });

    // deterministic random so the leaf is the same on every visit
    let s = 5376; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const unit = Math.sqrt(L * half) / 100, nodes = [], attract = [];
    const add = (x, y, p) => { nodes.push({ x, y, p, n: 0 }); return nodes.length - 1; };
    let prev = -1; const mid = [];
    for (let i = 0; i <= 150; i++) { prev = add(...at(i / 150, 0), prev); mid.push(prev); }
    laterals.forEach((pts, i) => {
      const u0 = .07 + i * (.7 / (N - 1)); prev = mid[Math.round(u0 * 150)];
      pts.forEach((p, k) => {
        if (!k) return; const q = pts[k - 1];
        for (let j = 1; j <= 3; j++) prev = add(q[0] + (p[0] - q[0]) * j / 3, q[1] + (p[1] - q[1]) * j / 3, prev);
      });
    });
    const fixed = nodes.length;
    for (let i = 0; i < 2600; i++) { const u = .01 + rnd() * .97, v = (rnd() * 2 - 1) * .97; if (rnd() < width(u)) attract.push({ p: at(u, v), d: 1e9, k: -1, last: -2, wait: 0 }); }
    let from = 0; const layer = []; // only some points on the main veins may sprout, so growth has to branch
    const seed = k => k >= fixed || (k <= 150 ? k % 6 === 3 : (k - 151) % 78 % 11 === 6);
    for (let g = 0; g < 90 && attract.length; g++) {
      const pull = new Map();
      for (let i = attract.length - 1; i >= 0; i--) {
        const a = attract[i];
        for (let k = from; k < nodes.length; k++) { if (!seed(k)) continue; const dx = nodes[k].x - a.p[0], dy = nodes[k].y - a.p[1], d = dx * dx + dy * dy; if (d < a.d) { a.d = d; a.k = k; } }
        a.wait = a.k === a.last ? a.wait + 1 : 0; a.last = a.k; // stuck between two pulls
        if (a.d < unit * unit * 3 || a.wait > 2) { attract[i] = attract[attract.length - 1]; attract.pop(); continue; }
        const n = nodes[a.k], d = Math.sqrt(a.d), q = pull.get(a.k) || [0, 0];
        q[0] += (a.p[0] - n.x) / d; q[1] += (a.p[1] - n.y) / d; pull.set(a.k, q);
      }
      from = nodes.length; if (!pull.size) break;
      const start = nodes.length;
      pull.forEach((q, k) => { const m = Math.hypot(q[0], q[1]) || 1; add(nodes[k].x + q[0] / m * unit * 1.1, nodes[k].y + q[1] / m * unit * 1.1, k); });
      layer.push([start, nodes.length]);
    }
    for (let i = nodes.length - 1; i > 0; i--) { nodes[i].n = nodes[i].n || 1; if (nodes[i].p >= 0) nodes[nodes[i].p].n += nodes[i].n; }
    veins = nodes; steps = [];
    for (let i = 0; i < 25; i++) { // midrib and side veins first
      const set = []; for (let k = 1; k <= 150; k++) if (Math.floor(k / 151 * 25) === i) set.push(k);
      for (let v = 0; v < N; v++) for (let k = 0; k < 78; k++) if (Math.min(24, Math.floor(v * 2 + k / 78 * 10)) === i) set.push(151 + v * 78 + k);
      steps.push(set);
    }
    layer.forEach(([a, b]) => steps.push(Array.from({ length: b - a }, (_, i) => a + i)));
    steps.fixed = fixed; step = 0;

    gw = Math.ceil(W / 12); gh = Math.ceil(H / 12);
    heat = new Float32Array(gw * gh); goal = new Float32Array(gw * gh);
    small = document.createElement("canvas"); small.width = gw; small.height = gh; smallCtx = small.getContext("2d"); img = smallCtx.createImageData(gw, gh);
    centres = letters.map(l => { const b = l.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
  }

  function grow(count) {
    for (; count-- && step < steps.length; step++) for (const i of steps[step]) {
      const n = veins[i], p = veins[n.p]; if (!p) continue;
      const main = i <= 150, side = i < steps.fixed;
      inkCtx.globalAlpha = side ? 1 : .62;
      inkCtx.lineWidth = main ? 1.6 + 5 * (1 - i / 150) : side ? 1 + 1.8 * (1 - ((i - 151) % 78) / 78) : Math.min(1.5, .45 + Math.sqrt(n.n) * .13);
      inkCtx.beginPath(); inkCtx.moveTo(p.x, p.y); inkCtx.lineTo(n.x, n.y); inkCtx.stroke();
    }
  }

  function aim(list) { // list of [x, y, radius, strength]
    spots = list;
    for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
      let h = 0; const px = (x + .5) * W / gw, py = (y + .5) * H / gh;
      for (const [sx, sy, r, k] of list) { const d = ((px - sx) ** 2 + (py - sy) ** 2) / (r * r); if (d < 6) h = Math.max(h, k * Math.exp(-d)); }
      goal[i] = h;
    }
    const cx = list.length ? list.reduce((a, s) => a + s[0], 0) / list.length : W / 2;
    const cy = list.length ? list.reduce((a, s) => a + s[1], 0) / list.length : 0;
    letters.forEach((l, i) => { // the name leans towards the same spot
      const near = tall ? .5 + .5 * Math.cos(Math.min(1, Math.abs(cx / W - centres[i][0] / W)) * Math.PI) : Math.exp(-(((centres[i][0] - cx) / (W * .16)) ** 2));
      l.style.fontStretch = Math.round(tall ? 72 + near * 30 : 72 + near * 70) + "%";
    });
    links.forEach(a => a.classList.remove("at"));
    run();
  }
  function lookAt(i) {
    const r = half * .3;
    aim(laterals[i].filter((_, k) => k % 3 === 0).map((p, k) => [p[0], p[1], r * (1.05 - k * .045), .62 + k * .045]));
    links[i].classList.add("at");
  }

  function draw() {
    for (let i = 0; i < heat.length; i++) {
      const c = Math.min(255, heat[i] * 255) | 0, o = i * 4;
      img.data[o] = LUT[c * 3]; img.data[o + 1] = LUT[c * 3 + 1]; img.data[o + 2] = LUT[c * 3 + 2]; img.data[o + 3] = 255;
    }
    smallCtx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; ctx.lineCap = "round"; // stem
    const a = at(0, 0); ctx.beginPath(); ctx.moveTo(...a);
    if (tall) ctx.quadraticCurveTo(a[0], H, a[0] - 20, H + 10); else ctx.quadraticCurveTo(a[0] / 2, a[1], -5, a[1] + 24);
    ctx.stroke();
    ctx.save(); ctx.clip(outline); ctx.imageSmoothingQuality = "high"; ctx.drawImage(small, 0, 0, W, H); ctx.restore();
    ctx.drawImage(ink, 0, 0, W, H);
  }
  function frame() {
    raf = 0; let moving = step < steps.length;
    grow(still ? 999 : 1);
    for (let i = 0; i < heat.length; i++) { const d = goal[i] - heat[i]; if (Math.abs(d) > .004) { heat[i] += still ? d : d * .1; moving = true; } }
    draw(); if (moving) run();
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function start() { build(); lookAt(N - 1); }
  box.addEventListener("pointermove", e => {
    if (e.target.tagName === "A") return; used = true;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    aim([[x, y, half * .55, 1]]);
    let best = -1, bd = (half * .3) ** 2;
    laterals.forEach((pts, i) => pts.forEach(p => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = i; } }));
    if (best >= 0) links[best].classList.add("at");
  });
  links.forEach((a, i) => { for (const ev of ["pointerenter", "focus"]) a.addEventListener(ev, () => { used = true; lookAt(i); }); });
  let w0 = innerWidth, t;
  addEventListener("resize", () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(start, 200); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    start();
    if (still) return; // one look along the veins, then rest
    let k = 0; const tour = setInterval(() => { if (used || k >= N) return clearInterval(tour); lookAt(k++); }, 1100);
  });
})();
