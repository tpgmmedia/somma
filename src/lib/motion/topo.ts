/**
 * Animated topographic contour map, drawn with marching squares over
 * drifting Perlin noise. Every fifth line is an index contour, as on survey
 * maps. Optional pointer "hill" and a mission route with waypoints.
 */

export type TopoVariant = "hero" | "amber" | "mute";

type Preset = {
  cell: number;
  scale: number;
  speed: number;
  color: string;
  a: number;
  ai: number;
  pointer: boolean;
  grid: boolean;
  fps: number;
  step: number;
};

const PRESETS: Record<TopoVariant, Preset> = {
  hero: { cell: 14, scale: 0.0019, speed: 0.035, color: "232,235,226", a: 0.085, ai: 0.2, pointer: true, grid: true, fps: 40, step: 0.085 },
  amber: { cell: 16, scale: 0.0032, speed: 0.03, color: "232,166,58", a: 0.13, ai: 0.32, pointer: true, grid: false, fps: 30, step: 0.1 },
  mute: { cell: 16, scale: 0.0028, speed: 0.02, color: "232,235,226", a: 0.06, ai: 0.14, pointer: false, grid: false, fps: 24, step: 0.1 },
};

const ROUTE_NAMES = ["Purpose", "Ministry", "Missions"];

function perlin(seed: number) {
  const perm = Array.from({ length: 256 }, (_, i) => i);
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const p = new Uint8Array(512);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (t: number, a: number, b: number) => a + t * (b - a);
  const grad = (h: number, x: number, y: number, z: number) => {
    const k = h & 15;
    const u = k < 8 ? x : y;
    const v = k < 4 ? y : k === 12 || k === 14 ? x : z;
    return (k & 1 ? -u : u) + (k & 2 ? -v : v);
  };
  return (x: number, y: number, z: number) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      w,
      lerp(v, lerp(u, grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z)), lerp(u, grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z))),
      lerp(v, lerp(u, grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1)), lerp(u, grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1))),
    );
  };
}

export class Topo {
  route: { p: number } | null;
  private ctx: CanvasRenderingContext2D;
  private o: Preset;
  private noise: (x: number, y: number, z: number) => number;
  private t: number;
  private visible = false;
  private last = 0;
  private raf: number | null = null;
  private ptr = { x: 0, y: 0, tx: 0, ty: 0, k: 0, tk: 0 };
  private seg = new Float32Array(8);
  private w = 0;
  private h = 0;
  private cs = 16;
  private cols = 0;
  private rows = 0;
  private f = new Float32Array(0);
  private cleanups: Array<() => void> = [];
  private reduce: boolean;

  constructor(private canvas: HTMLCanvasElement, variant: TopoVariant, seed = 7, withRoute = false) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D not supported");
    this.ctx = ctx;
    this.o = { ...PRESETS[variant] };
    this.noise = perlin(seed);
    this.t = seed * 3.7;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.route = withRoute ? { p: this.reduce ? 1 : 0 } : null;

    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        this.visible = e.isIntersecting;
        if (this.visible) this.kick();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);
    const onVis = () => !document.hidden && this.visible && this.kick();
    document.addEventListener("visibilitychange", onVis);
    this.cleanups.push(() => ro.disconnect(), () => io.disconnect(), () => document.removeEventListener("visibilitychange", onVis));

    const fine = window.matchMedia("(pointer: fine)").matches;
    if (this.o.pointer && fine && !this.reduce && canvas.parentElement) {
      const host = canvas.parentElement;
      const move = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        this.ptr.tx = e.clientX - r.left;
        this.ptr.ty = e.clientY - r.top;
        if (this.ptr.k < 0.01) {
          this.ptr.x = this.ptr.tx;
          this.ptr.y = this.ptr.ty;
        }
        this.ptr.tk = 1;
      };
      const leave = () => (this.ptr.tk = 0);
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", leave);
      this.cleanups.push(() => host.removeEventListener("pointermove", move), () => host.removeEventListener("pointerleave", leave));
    }
    this.resize();
  }

  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.cleanups.forEach((fn) => fn());
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cs = this.w < 700 ? this.o.cell + 4 : this.o.cell;
    this.cols = Math.ceil(this.w / this.cs) + 1;
    this.rows = Math.ceil(this.h / this.cs) + 1;
    this.f = new Float32Array(this.cols * this.rows);
    this.draw();
  }

  kick() {
    if (this.reduce || this.raf) return;
    this.last = 0;
    const loop = (now: number) => {
      this.raf = null;
      if (!this.visible || document.hidden) return;
      if (now - this.last >= 1000 / this.o.fps) {
        const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
        this.last = now;
        this.t += dt * this.o.speed;
        this.draw();
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  draw() {
    if (!this.w) return;
    const { ctx, cs, cols, rows, f, o, seg, ptr: p } = this;
    const n = this.noise, s = o.scale, t = this.t;
    p.x += (p.tx - p.x) * 0.12;
    p.y += (p.ty - p.y) * 0.12;
    p.k += (p.tk - p.k) * 0.06;
    const amp = 0.55 * p.k, sig2 = 2 * 130 * 130;

    for (let j = 0; j < rows; j++) {
      const y = j * cs;
      for (let i = 0; i < cols; i++) {
        const x = i * cs;
        let v = n(x * s, y * s, t) * 0.75 + n(x * s * 2.3 + 31.7, y * s * 2.3 + 11.1, t * 1.4) * 0.25;
        if (amp > 0.002) {
          const dx = x - p.x, dy = y - p.y;
          v += amp * Math.exp(-(dx * dx + dy * dy) / sig2);
        }
        f[j * cols + i] = v;
      }
    }

    ctx.clearRect(0, 0, this.w, this.h);
    if (o.grid) {
      ctx.beginPath();
      for (let x = 160; x < this.w; x += 160) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, this.h); }
      for (let y = 160; y < this.h; y += 160) { ctx.moveTo(0, y + 0.5); ctx.lineTo(this.w, y + 0.5); }
      ctx.strokeStyle = "rgba(232,235,226,.035)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    let k = 0;
    for (let L = -0.9; L <= 0.9; L += o.step, k++) {
      const index = k % 5 === 0;
      ctx.beginPath();
      for (let j = 0; j < rows - 1; j++) {
        const y = j * cs, r0 = j * cols, r1 = r0 + cols;
        for (let i = 0; i < cols - 1; i++) {
          const a = f[r0 + i], b = f[r0 + i + 1], c = f[r1 + i + 1], d = f[r1 + i];
          const x = i * cs;
          let m = 0;
          if (a < L !== b < L) { seg[m++] = x + ((L - a) / (b - a)) * cs; seg[m++] = y; }
          if (b < L !== c < L) { seg[m++] = x + cs; seg[m++] = y + ((L - b) / (c - b)) * cs; }
          if (d < L !== c < L) { seg[m++] = x + ((L - d) / (c - d)) * cs; seg[m++] = y + cs; }
          if (a < L !== d < L) { seg[m++] = x; seg[m++] = y + ((L - a) / (d - a)) * cs; }
          if (m >= 4) {
            ctx.moveTo(seg[0], seg[1]);
            ctx.lineTo(seg[2], seg[3]);
            if (m === 8) { ctx.moveTo(seg[4], seg[5]); ctx.lineTo(seg[6], seg[7]); }
          }
        }
      }
      ctx.strokeStyle = `rgba(${o.color},${index ? o.ai : o.a})`;
      ctx.lineWidth = index ? 1.25 : 0.75;
      ctx.stroke();
    }
    if (this.route) this.drawRoute();
  }

  private drawRoute() {
    const { ctx, w, h } = this;
    const route = this.route!;
    const narrow = w < 700;
    const pts = (narrow ? [[0.16, 0.2], [0.74, 0.27], [0.48, 0.4]] : [[0.58, 0.24], [0.82, 0.4], [0.68, 0.64]]).map(([x, y]) => [x * w, y * h]);
    const lens: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(l);
      total += l;
    }
    let rem = route.p * total;

    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -this.t * 420;
    ctx.strokeStyle = "rgba(232,166,58,.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && rem > 0; i++) {
      const q = Math.min(1, rem / lens[i - 1]);
      ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q);
      rem -= lens[i - 1];
    }
    ctx.stroke();
    ctx.restore();

    const pulse = (this.t * 6) % 1;
    let acc = 0;
    ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
    pts.forEach(([x, y], i) => {
      if (i > 0) acc += lens[i - 1];
      if (route.p * total < acc - 0.5) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(232,166,58,${(1 - pulse) * 0.6})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 6 + pulse * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#e8a63a";
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
      ctx.fillStyle = "rgba(232,235,226,.78)";
      ctx.fillText(`0${i + 1}  ${ROUTE_NAMES[i].toUpperCase()}`, x + 16, y + 4);
    });
  }
}
