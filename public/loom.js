// The loom: draws pictures on live threads. Aleppo's own ikat, tarbit, ties and dyes the warp before it is woven,
// so a picture only appears when the threads line up. Every picture here behaves the same way.
// Plain WebGL 2, no library. app.js decides where it runs; without it the ordinary pictures simply show.

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

/** The pattern of the dyers. hall.js uses it as well: it needs hash() and dye[]. */
export const IKAT = `// An ikat drawn from its number: mirrored medallions in rings, half dropped in every other column, with a striped band between.
// Each number uses three to five of the dyes.
vec3 ikat(vec2 p, float s){
  float wide = 1., band = .2 + .16 * hash(s + 3.), tall = 1.25 + .7 * hash(s + 5.), base = floor(hash(s + 1.) * 6.), many = 3. + floor(hash(s + 29.) * 2.6), jump = 1. + floor(hash(s + 31.) * 2.) * 4.;
  float X = p.x / (wide + band) + .5 * wide / (wide + band), c = floor(X), x = fract(X) * (wide + band);
  #define DYE(n) dye[1 + int(mod(base + mod(n, many) * jump, 6.))]
  if (x > wide) {
    float b = (x - wide) / band; if (b < .2 || b > .8) return DYE(1.);
    return fract(p.y * 2.6 + abs(b - .5) * 1.1) < .5 ? dye[0] : DYE(2.);
  }
  float v = p.y / tall + .5 * mod(c, 2.); vec2 m = vec2(abs(x / wide - .5), abs(fract(v) - .5)) * 2.;
  float diamond = m.x + m.y, disc = length(m) * 1.12, box = max(m.x * 1.05, m.y);
  float a = hash(s + 7.), b = hash(s + 9.), horns = (.1 + .16 * hash(s + 13.)) * cos(m.y * 9.42 + hash(s + 17.) * 3.) * (1. - m.y);
  float g = (mix(mix(diamond, disc, a * .8), box, b * .45) + horns) * (3.2 + floor(hash(s + 19.) * 3.)), k = floor(g);
  return fract(g) < .15 ? dye[0] : DYE(k);
}
`;

const FRAGMENT = `#version 300 es
precision highp float; precision highp int;
uniform vec2 R;                 // canvas, in pixels
uniform float N, M, T;          // threads across, spare threads at each side, seconds
uniform float thick, weft, twill, fold, detail, loose, dpr, gain;
uniform int span;               // how far a thread may stray, in threads
uniform bool ends;              // some threads stop inside the picture
uniform vec3 ground, dye[7];
uniform vec4 veil;              // darkness for the words: towards x=0, x=1, top, bottom
uniform vec2 low;               // where the darkness at the bottom begins and where it is full
uniform sampler2D D, A, B, C;   // D: two rows, one column per thread; C: letters, white on black
uniform vec4 fa, fb;            // how each picture covers the cloth
uniform float ka, kb, kc;       // above zero: no picture but a pattern with this number; kc is the cloth behind
uniform float la, lb, motif;    // sharpness step of each picture; height of a pattern's motif
uniform bool cut;               // the picture shows inside the letters of C only, undyed night threads outside
uniform float part;             // 0 to 1: the cloth parts in the middle, as when somebody walks through it, and slides out at both sides
uniform float edge;             // 0: letters change from thread to thread, 1: their edges are clean
uniform bvec2 wet;              // which of the two is a film: its light and dark are dyed
uniform ivec3 bath;             // the dyes for that, from dark to light, after the night blue
out vec4 o;

float hash(float n){ return fract(sin(n * 127.1 + 11.7) * 43758.5453); }

${IKAT}// A film takes four dyes by its light and dark, with short soft steps between them, as in resist dyeing.
// Its smallest copy is one dot, the average of the picture, so dark scenes and light ones both use all four.
vec3 dip(vec3 c, vec3 all){
  const vec3 eye = vec3(.3, .59, .11); float e = dot(all, eye), l = smoothstep(e * .35, e * 1.25 + .1, dot(c, eye)) * 3., k = min(2., floor(l)), t = smoothstep(.22, .78, l - k);
  return mix(k < 1. ? dye[6] : dye[k < 2. ? bath.x : bath.y], dye[k < 1. ? bath.x : k < 2. ? bath.y : bath.z], t);
}
vec3 look(sampler2D t, vec4 f, float k, float l, bool film, vec2 p){
  if (k > 0.) return ikat(vec2((p.x - .5) * R.x, p.y * R.y) / (motif * dpr), k);
  vec3 c = textureLod(t, (p - .5) * f.xy + f.zw, l).rgb; return film ? dip(c, textureLod(t, vec2(.5), 12.).rgb) : c;
}
void main(){
  float W = R.x / N, y = 1. - gl_FragCoord.y / R.y, x0 = gl_FragCoord.x / W, hang = smoothstep(0., .5, y), push = 0.;
  if (part > 0.) {
    // hands push the threads aside at the height of a person; at the rail above they follow later
    push = clamp(part * 1.75 - .75 * pow(1. - y, 1.4) - .08 * (1. + sin(y * 9. + T)) * part, 0., 1.); float u = x0 / N * 2. - 1., far = abs(u); if (far < push) { o = vec4(0); return; }
    x0 = (sign(u) * (far - push) / (1. - .5 * push) + 1.) * .5 * N;
  }
  // the cloth hangs from its top edge: slow folds move it sideways and turn it towards the light
  float p = x0 / N, a1 = p * 9. + sin(y * 1.9 + T * .33) * .8 + T * .22, a2 = p * 17. - T * .16 + y * 2.3;
  float turn = cos(a1) * .62 + cos(a2) * .38, X = x0 + M + (sin(a1) * .62 + sin(a2) * .38) * fold * hang * 2.6;
  float tail = loose > 0. ? smoothstep(1. - loose, 1., y) : 0., gone = loose > 0. ? smoothstep(1. - loose * 1.04, 1. - loose * .9, y) : 0.;

  // the thread nearest to this point, after every thread has been pushed or plucked
  float best = 99., past = 99., id = 0., centre = 0.; vec4 q = vec4(0);
  for (int k = -span; k <= span; k++) {
    float i = floor(X) + float(k); if (i < 0. || i >= N + 2. * M) continue;
    vec4 a = texelFetch(D, ivec2(int(i), 0), 0); vec2 b = ends ? texelFetch(D, ivec2(int(i), 1), 0).xy : vec2(2, 0); if (y > b.x) { past = min(past, abs(X - i - .5)); continue; }
    float s = y < a.y ? y / a.y : (1. - y) / (1. - a.y);
    float c = i + .5 + a.x * sin(s * 1.5708) * (1. - tail) + tail * tail * (sin(T * 1.1 + i * .7) * .45 + b.y * 1.5), e = abs(X - c);
    if (e < best) { best = e; id = i; centre = c; q = a; }
  }
  float rad = thick * .5 * mix(1., .66, tail), n = (X - centre) / rad;
  bool warp = best < rad, empty = ends && (best > 50. || past < best);  // empty: the thread that belongs here has already ended

  // crossing threads, row by row from the top
  float rows = R.y / W, Y = y * rows, j = floor(Y), v = (fract(Y) - .5) * 2.; bool row = (j + .5) / rows < weft && gone <= 0. && best < 1.2;
  bool under = row && (twill > .5 ? mod(id + j, 4.) < 2. : mod(id + j, 2.) < 1.);
  vec2 at; float light, open = 0., own = X;
  if (warp && !under) {
    own = mix(id + .5, id + .5 + X - centre, edge); at = vec2(mix(id + .5, id + .5 + X - centre, detail), y + q.z);
    light = .42 + .66 * sqrt(max(0., 1. - n * n)) - .1 * n + sin(Y * 3.6 + n * 1.9 + hash(id) * 6.28) * .055 * (1.2 - weft * .7);
    if (row) light *= .76 + .3 * cos(v * 1.45);
  } else if (row) {
    at = vec2(X, mix(j + .5, Y, detail) / rows + q.z * .5);
    light = (.46 + .6 * sqrt(max(0., 1. - v * v * .92)) - .08 * v) * (.78 + .28 * cos((fract(X) - .5) * 2.9));
  } else {
    // between the threads it is dark; where they are pushed well apart, the cloth behind shows
    if (gone >= 1. || empty) { o = loose > 0. ? vec4(0) : vec4(ground, 1.); return; }
    open = kc > 0. ? smoothstep(.7, 1.5, best) : 0.; at = vec2(X, y + q.z); light = .34 * smoothstep(.9, .3, best);
  }
  at.x = (at.x - M) / N;
  // each thread takes the new colour along its length, neighbours from opposite ends
  float run = mod(id, 2.) < 1. ? y : 1. - y, m = q.w <= 0. ? 0. : q.w >= 1. ? 1. : smoothstep(0., .1, q.w * 1.1 - run);
  float ink = cut ? textureLod(C, vec2((own - M) / N, at.y), 0.).r : 1.; vec3 col = vec3(0);
  if (ink > 0.) col = mix(m < 1. ? look(A, fa, ka, la, wet.x, at) : vec3(0), m > 0. ? look(B, fb, kb, lb, wet.y, at) : vec3(0), m);
  if (cut) col = mix(ground * 1.9 + .02, col, ink);
  float sheen = pow(max(0., turn), 3.) * fold;
  col *= light * gain * (1. + turn * .3 * fold * hang) * (1. - push * .35); col += col * sheen * .35 + sheen * .03;
  if (!warp && !row) {
    col = mix(ground, col, .7);
    if (open > 0.) { float d = floor(X * 1.5); vec3 back = ikat(vec2(((d + .5) / 1.5 - M) / N - .5, y + .012 * hash(d)) * R / (motif * dpr), kc); float z = fract(X * 1.5) * 2. - 1.; col = mix(col, back * (.3 + .5 * sqrt(1. - z * z)), open); }
  }
  float dark = 1. - (1. - veil.x * smoothstep(.72, 0., p)) * (1. - veil.y * smoothstep(.28, 1., p)) * (1. - veil.z * smoothstep(.34, 0., y)) * (1. - veil.w * smoothstep(low.x, low.y, y));
  col = mix(col, col * .16 + ground * .8, dark);
  col += (hash(gl_FragCoord.x * .013 + gl_FragCoord.y * 1.71 + fract(T)) - .5) * .012;
  float alpha = warp ? 1. : 1. - gone; o = vec4(col * alpha, alpha);
}`;

const UNIFORMS = ['R', 'N', 'M', 'T', 'thick', 'weft', 'twill', 'fold', 'detail', 'loose', 'dpr', 'gain', 'span', 'ends', 'ground', 'dye', 'veil', 'low', 'D', 'A', 'B', 'C', 'fa', 'fb', 'ka', 'kb', 'kc', 'la', 'lb', 'motif', 'cut', 'part', 'edge', 'wet', 'bath'];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
export const DYES = ['#f3f1ea', '#32349a', '#d23a22', '#f2ab27', '#15a3a1', '#3fa639', '#14153b'];
const noise = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - clamp(x)) ** 4, soft = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
/** A steady number from a word, so every event and page keeps its own pattern. */
export const seed = word => { let h = 7; for (const c of String(word)) h = (h * 31 + c.codePointAt(0)) % 9973; return 1 + h; };

export class Loom {
  /** pitch: width of one thread in CSS pixels. span: how many threads aside one may be pushed. */
  constructor(canvas, { pitch = 9, motif = 300, max = 1.75, ground = '#0b0c24', spare = 6, span = 4, behind = 0, dyes = DYES } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2');
    Object.assign(this, { canvas, pitch, max, spare, span, quality: 1, clock: 0, from: 0, to: 0, sources: [], lost: false, shape: -1 });
    this.now = { thick: 1, weft: 0, twill: 0, fold: .3, detail: .6, part: 0, edge: .4, loose: 0, gain: 1.1, motif, kc: behind, ground: hex(ground), veil: [0, 0, 0, 0], low: [.25, 1], bath: [1, 4, 0] };
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, prog = this.prog = gl.createProgram();
    const parts = [make(gl.VERTEX_SHADER, VERTEX), make(gl.FRAGMENT_SHADER, FRAGMENT)]; parts.forEach(s => gl.attachShader(prog, s)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(parts.map(s => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(prog));
    gl.useProgram(prog); this.u = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.uniform3fv(this.u.dye, dyes.flatMap(hex)); gl.uniform1i(this.u.D, 0); gl.uniform1i(this.u.A, 1); gl.uniform1i(this.u.B, 2); gl.uniform1i(this.u.C, 3); gl.uniform1i(this.u.span, span);
    this.data = this.texture(gl.NEAREST); this.blank = this.texture(gl.LINEAR); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); });
    this.resize();
  }
  texture(filter, small = filter) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  /** Letters, white on a black canvas of the same shape as the cloth: from now on pictures show inside them only. */
  cut(canvas) { const gl = this.gl; this.shape = this.add(canvas); gl.bindTexture(gl.TEXTURE_2D, this.sources[this.shape].tex); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }
  /** A picture, a film, a canvas, or a number for a pattern. Returns its place. */
  add(what) {
    const gl = this.gl, film = what instanceof HTMLVideoElement, s = typeof what === 'number' ? { pattern: what, ready: true } : { el: what, film, tex: this.texture(gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR), ready: false, aspect: 1, wide: 1 }; this.sources.push(s);
    if (what instanceof HTMLImageElement) { const go = () => what.decode().then(() => this.load(s), () => {}); what.complete && what.naturalWidth ? go() : what.addEventListener('load', go, { once: true }); } else if (what instanceof HTMLCanvasElement) this.load(s);
    return this.sources.length - 1;
  }
  load(s) {
    const gl = this.gl, w = s.el.naturalWidth || s.el.videoWidth || s.el.width, h = s.el.naturalHeight || s.el.videoHeight || s.el.height; if (this.lost || !w || !h) return;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, s.el); gl.generateMipmap(gl.TEXTURE_2D); s.wide = w; s.aspect = w / h; s.ready = true;
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, d = this.dpr = Math.max(.6, Math.min(devicePixelRatio || 1, this.max) * this.quality);
    if (!w || !h) return; this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d); this.width = w; this.height = h;
    const n = Math.max(12, Math.round(w / this.pitch)); if (n === this.count) return; this.count = n; const all = this.all = n + this.spare * 2, row = v => new Float32Array(all).fill(v ?? 0);
    Object.assign(this, { side: row(), speed: row(), touched: row(.5), pixels: new Float32Array(all * 8) });
    // threads are tied in bundles, so neighbours slip together and each a little on its own
    this.stray = Float32Array.from({ length: all }, (_, i) => { const b = i / 7, k = Math.floor(b), f = soft(b - k); return (noise(k) * (1 - f) + noise(k + 1) * f) * 2 - 1 + (noise(i + 400) - .5) * .9; });
    this.late = Float32Array.from({ length: all }, (_, i) => noise(i + 900));
  }
  /** The pointer goes between the threads and holds them apart; those it lets go ring on. x and y from 0 to 1, null to leave. */
  touch(x, y, reach = 7) { this.hand = x == null ? null : { x: x * this.count + this.spare, y: clamp(y, .06, .94), reach }; }
  pluck(x, y, force = 1) { const c = x * this.count + this.spare; for (let i = Math.max(0, Math.floor(c - 3)); i < Math.min(this.all, c + 3); i++) { this.speed[i] += force * 40 * (1 - Math.abs(i + .5 - c) / 3.6); this.touched[i] = clamp(y, .08, .92); } }
  /** dt: seconds. slip: how far out of line. progress: from one picture to the next. drop: 0 to 1, threads falling in. */
  draw(dt, { slip = 0, progress = 0, drop = 1, spread = .55 } = {}) {
    if (this.lost || !this.count) return; const { gl, u, now, all, side, speed, touched, pixels, hand, span } = this, step = Math.min(dt, 1 / 30) / 3, most = span - .9, ends = now.loose > 0 || drop < 1; this.clock += dt;
    for (let i = 0; i < all; i++) {
      let to = 0, stiff = 1500, slow = 3.6;
      if (hand) { const d = i + .5 - hand.x, a = Math.abs(d); if (a < hand.reach) { to = Math.sign(d || 1) * most * (1 - a / hand.reach) ** 1.5; stiff = 900; slow = 34; touched[i] += (hand.y - touched[i]) * .3; } }
      let x = side[i], s = speed[i]; for (let k = 0; k < 3; k++) { s += ((to - x) * stiff - s * slow) * step; x += s * step; } side[i] = clamp(x, -most, most); speed[i] = s;
      const p = clamp(progress * (1 + spread) - this.late[i] * spread), k = i * 4, k2 = (all + i) * 4;
      pixels[k] = side[i]; pixels[k + 1] = touched[i]; pixels[k + 2] = this.stray[i] * (slip + Math.sin(p * Math.PI) * .1); pixels[k + 3] = p;
      const fall = clamp(drop * 1.6 - this.late[i] * .6); pixels[k2] = drop < 1 ? fall * fall * 1.02 : now.loose ? 1 - now.loose * (.03 + .8 * this.late[(i * 7) % all]) : 2; pixels[k2 + 1] = this.stray[(i * 3) % all];
    }
    const s = this.sources, a = s[this.from]?.ready ? s[this.from] : s[this.to], b = s[this.to]?.ready ? s[this.to] : a; if (!a?.ready) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    [a, b].forEach((x, i) => { if (x.film && x.fresh) { x.fresh = false; this.load(x); } gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, x.tex ?? this.blank); });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.data); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, all, 2, 0, gl.RGBA, gl.FLOAT, pixels);
    const cover = x => { const k = x.aspect / (this.width / this.height) || 1, z = .97; return k > 1 ? [z / k, z, x.x ?? .5, x.y ?? .5] : [z, z * k, x.x ?? .5, x.y ?? .5]; }, fa = cover(a), fb = cover(b), c = s[this.shape], lod = (x, f) => !x.wide ? 0 : Math.max(0, Math.log2(x.wide * f[0] / this.canvas.width));
    gl.uniform4fv(u.fa, fa); gl.uniform4fv(u.fb, fb); gl.uniform1f(u.ka, a.pattern ?? 0); gl.uniform1f(u.kb, b.pattern ?? 0); gl.uniform1f(u.la, lod(a, fa)); gl.uniform1f(u.lb, lod(b, fb)); gl.uniform2i(u.wet, a.film, b.film); gl.uniform3iv(u.bath, now.bath); gl.uniform1i(u.ends, ends);
    gl.uniform1i(u.cut, !!c); if (c) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.tex); }
    gl.uniform2f(u.R, this.canvas.width, this.canvas.height); gl.uniform1f(u.N, this.count); gl.uniform1f(u.M, this.spare); gl.uniform1f(u.T, this.clock % 1000); gl.uniform1f(u.dpr, this.dpr);
    for (const k of ['thick', 'weft', 'twill', 'fold', 'detail', 'part', 'edge', 'loose', 'gain', 'motif', 'kc']) gl.uniform1f(u[k], now[k]);
    gl.uniform3fv(u.ground, now.ground); gl.uniform4fv(u.veil, now.veil); gl.uniform2fv(u.low, now.low); gl.drawArrays(gl.TRIANGLES, 0, 3); this.drawn = true;
  }
}
