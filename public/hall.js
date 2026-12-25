// The Trade House is an exhibition. This file draws its hall and leads the visitor through it, from piece to piece.
// Everything in the hall is made of threads. Arches grow out of the floor and meet overhead; every photograph comes down from the rigging as a bundle of loose
// threads, the threads fall into line, as in ikat, and the picture stands there woven, with the light on it and its name beside it in very large type.
// The names and links are ordinary text of the page (render.js), so search engines, screen readers and the keyboard find them; app.js decides when all this runs.
// Plain WebGL 2, no library. Measures are metres: x to the right, y up from the floor, z into the depth of the hall.

const HEAD = `#version 300 es
precision highp float; precision highp int;
float hash(float n){ return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
`;
const EYE = HEAD + `
uniform vec3 eye;    // where the visitor stands
uniform vec4 gaze;   // cosine and sine of the turn of the head, then of its tilt
uniform vec4 lens;   // focal length across and up, and how far the middle of the view lies from the middle of the screen
uniform float T;     // seconds
vec4 see(vec3 p){
  vec3 q = p - eye; float x = q.x * gaze.x - q.z * gaze.y, z = q.x * gaze.y + q.z * gaze.x;
  return vec4(vec2(x * gaze.z - q.y * gaze.w, x * gaze.w + q.y * gaze.z) * lens.xy + lens.zw * z, z - .1, z);
}
`;
const PAINT = HEAD + `
out vec4 o; const vec3 CHALK = vec3(.953, .945, .918);
uniform vec4 glow; uniform vec2 px;   // glow: where the hall ends on the screen, the shape of the screen, and how far the hall has woken up
vec3 haze(){ vec2 q = (gl_FragCoord.xy * px - 1. - glow.xy) * vec2(glow.z * .62, 1.); return mix(vec3(.036, .039, .128), mix(vec3(.04, .043, .15), vec3(.098, .104, .4), glow.w), exp(-dot(q, q) * 1.9)); }
uniform vec4 calm; uniform float hush;   // calm: where the name stands on the screen; hush: how far all that is behind it steps back, so that the words can be read
float behind(){ vec2 q = (gl_FragCoord.xy * px - 1. - calm.xy) / calm.zw; return 1. - hush * (1. - smoothstep(.5, 1.6, length(q * q))); }
vec3 distant(vec3 c, float z, float thick, float clear){ return mix(haze(), c, exp(-max(0., z - 3.5) * thick) * clear); }   // everything far away melts into the same light
`;

const SKY = [HEAD + `void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0, 1); }`, PAINT + `void main(){ o = vec4(haze(), 1); }`];

/* the floor, and with another height the ceiling: warp threads run along both into the depth, and now and then a colour travels along one of them */
const FLOOR = [EYE + `
uniform float level; out vec3 p; out float far;
void main(){ p = vec3(gl_VertexID % 2 == 0 ? -26. : 26., level, eye.z + (gl_VertexID < 2 ? -1. : 46.)); gl_Position = see(p); far = gl_Position.w; }`, PAINT + `
in vec3 p; in float far; uniform float T, level, rolled, wide, wake, house; uniform vec3 spot[4], tint[4], dye[4]; uniform sampler2D rug;
float line(float at, float half_){ float w = fwidth(at), l = abs(fract(at) - .5); return mix(1. - smoothstep(half_ - w * .6, half_ + w * .6, l), 2. * half_, clamp(w * 1.8 - .5, 0., 1.)); }
void main(){
  bool top = level > 1.; float g = p.x / .2, id = floor(g), h = hash(id + .5), l = line(g, .055); vec3 light = vec3(0);
  if (!top) for (int i = 0; i < 4; i++) { vec2 q = p.xz - spot[i].xy; light += tint[i] * spot[i].z * exp(-dot(q * q, vec2(.42, .6))); }
  vec3 c = top ? vec3(.034, .037, .12) : vec3(.05, .054, .175); c += l * vec3(.2, .215, .52) * (top ? .4 : 1.) * wake * house;
  if (!top && h > .84) { float f = fract(p.z / 15. - T * (.05 + .08 * hash(id + 5.)) + h * 9.); c += l * dye[int(h * 97.) % 4] * smoothstep(0., .015, f) * (1. - smoothstep(.1, .34, f)) * 1.1 * wake; }
  c += light * .32; float e = abs(p.x) / wide, on = top ? 0. : (1. - smoothstep(1. - fwidth(e), 1., e)) * (1. - smoothstep(rolled - .02, rolled, p.z));
  if (on > 0.) { float y = p.z / (wide * 5.2); vec3 r = texture(rug, vec2(p.x / wide * .5 + .5, y)).rgb * (.8 + .2 * mix(1., sin(p.z * 190.) * .5 + .5, clamp(1.4 - fwidth(p.z) * 60., 0., 1.))); c = mix(c, r * (.5 * house + light * 1.1), on * .97); }
  float a = top ? 1. : mix(.8, 1., on); o = vec4(distant(c, far, .085, mix(1., behind(), .8)) * a, a);
}`];

/* an arch in the shape Aleppo and Samarkand share, drawn like the letters of this site: five threads side by side, here one behind the other as well */
const ARCH = [EYE + `
uniform vec4 arch; uniform float flip;   // arch: depth, half its width, its height, how far it has grown
out vec2 at; out float n, far, run; flat out int j;
void main(){
  j = gl_InstanceID % 5; float mirror = gl_InstanceID < 5 ? 1. : -1., pitch = arch.y * .04, off = float(j) * pitch, k = float(gl_VertexID >> 1) / 56., c = arch.y * -.35, base = arch.y * 1.35, R = base + off, foot = arch.z - sqrt(base * base - c * c), wide = acos(-c / R) + .04, s = k * (foot + R * wide) * arch.w;
  vec2 m = vec2(1, 0), p = vec2(arch.y + off, s); if (s > foot) { float a = (s - foot) / R; m = vec2(cos(a), sin(a)); p = vec2(c, foot) + R * m; }
  n = float(gl_VertexID & 1) * 2. - 1.; run = k; p += m * n * pitch * .47 * (arch.w < 1. ? min(1., (1. - k) * 14.) : 1.); at = p; gl_Position = see(vec3(p.x * mirror, p.y * flip, arch.x + float(j) * .06)); far = gl_Position.w;
}`, PAINT + `
in vec2 at; in float n, far, run; flat in int j; uniform vec3 dyeA, dyeB; uniform float show, grown, house;
void main(){ if (at.x < 0.) discard; vec3 c = j == 1 ? dyeA : j == 3 ? dyeB : CHALK; c *= (.4 + .6 * sqrt(max(0., 1. - n * n))) * house; c += c * smoothstep(.86, 1., run) * (1. - grown) * 1.6; c = distant(c, far, .055, behind()); o = vec4(c * show, show); }`];

/* a photograph on threads. loose 1: they hang apart, each at its own height; 0: they lie side by side and the picture is whole. They find their places first and their heights last. */
const CLOTH = [EYE + `
uniform vec3 at; uniform vec2 face, size; uniform float N, rig, tail, loose, swing;
out vec2 uv; out vec3 w; out float n, far, own;
void main(){
  own = float(gl_InstanceID); int k = gl_VertexID >> 1; float s = float(k), h = size.y * .5, y, wide; n = float(gl_VertexID & 1) * 2. - 1.;
  if (k < 4) { y = mix(h + rig, h + .05, s / 3.); wide = .34; }                          // bare threads, coming down from the rigging
  else if (k < 17) { y = mix(h, -h, (s - 4.) / 12.); wide = mix(1.12, .52, loose); }      // the picture
  else { y = -h - .02 - tail * (.5 + .5 * hash(own + 3.)) * (s - 17.) / 3.; wide = .46; } // the fringe
  float hang = (h + rig - y) / (2. * h + rig), u = (own + .5) / N - .5;
  float stray = loose * loose, x = u * size.x * (1. + .22 * stray) + (hash(own) - .5) * .2 * stray + sin(T * .6 + own * .37 + y * 1.3) * .04 * loose * hang + n * wide * size.x / N * .5;
  float z = (hash(own + 40.) - .5) * stray * .8 * hang + sin(T * .9 + u * 5. + y * 1.6) * (.008 + .05 * loose) * hang + swing * hang * hang;
  uv = vec2((own + .5 + n * .5) / N, (h - y) / size.y); w = vec3(at.x + x * face.x - z * face.y, at.y + y, at.z - x * face.y - z * face.x); gl_Position = see(w); far = gl_Position.w;
}`, PAINT + `
in vec2 uv; in vec3 w; in float n, far, own; uniform sampler2D photo; uniform vec4 fit; uniform vec3 eye, dyeA, dyeB, door; uniform float loose, lit, show, thick, ready, beyond;   // beyond: only what hangs further away than this steps back behind a name; door: depth, half width and height of the arch this picture is seen through
void main(){
  float r = sqrt(max(0., 1. - n * n)), a = show; vec3 c;
  if (door.y > 0. && eye.z < door.x) {
    vec3 q = mix(eye, w, (door.x - eye.z) / (w.z - eye.z)); float b = door.y * 1.35, d = door.y * -.35, foot = door.z - sqrt(b * b - d * d), x = abs(q.x), out_ = q.y < foot ? x - door.y : length(vec2(x - d, q.y - foot)) - b; a *= 1. - smoothstep(-fwidth(out_), 0., max(out_, -q.y)); if (a <= 0.) discard;
  }
  if (uv.y < 0. || uv.y > 1.) { int k = int(own) % 4; c = (k == 1 ? dyeA : k == 3 ? dyeB : CHALK) * (.3 + .7 * r) * (.34 + .46 * lit); if (uv.y < 0.) a *= smoothstep(-1.7, -.15, uv.y) * .8; }
  else {
    float slip = (hash(own + 9.) - .5) * .85 * loose * loose / (loose + .06); vec2 m = uv - vec2(.5, .3); int k = int(own) % 5; vec3 yarn = k == 1 ? dyeA : k == 3 ? dyeB : k == 4 ? vec3(.42, .45, .95) : CHALK; c = ready > 0. ? texture(photo, vec2(uv.x, uv.y + slip) * fit.xy + fit.zw).rgb : yarn;
    c = mix(c, yarn, loose * .62) * mix(1., .3 + .78 * r, .13 + .77 * loose) * mix(vec3(.44, .45, .62), vec3(1.08, 1.06, 1.03) * (1.03 - .26 * dot(m, m)), lit);
  }
  c = distant(c, far, thick, far > beyond ? behind() : 1.); o = vec4(c * a, a);
}`];

/* lint in the air: without it nobody sees how deep the hall is */
const LINT = [EYE + `
uniform float tall; out float a;
void main(){ float i = float(gl_VertexID), d = 13.; vec3 p = vec3((hash(i) - .5) * 9., .1 + hash(i + 50.) * 4.6, 0); p.z = eye.z + mod(hash(i + 90.) * d - eye.z + T * .05, d); p.xy += .22 * vec2(sin(T * .23 + i), cos(T * .19 + i * 1.7)); gl_Position = see(p); float z = gl_Position.w; gl_PointSize = clamp(.011 * lens.y * tall / z, 1., 7.); a = smoothstep(.3, 1.4, z) * smoothstep(d, d * .5, z) * (.25 + .75 * hash(i + 7.)); }`, PAINT + `
in float a; uniform float wake; void main(){ vec2 q = gl_PointCoord * 2. - 1.; o = vec4(vec3(.62, .66, 1.) * a * wake * .5 * smoothstep(1., .1, dot(q, q)), 0.); }`];

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), DYES = ['#15a3a1', '#f2ab27', '#d23a22', '#3fa639', '#6a6ff0'].map(hex);
/* the colours of the arches, and of the names beside the pictures: one pair for each stop */
export const PAIRS = [['#15a3a1', '#f2ab27'], ['#d23a22', '#f2ab27'], ['#3fa639', '#15a3a1'], ['#7f83f0', '#d23a22']];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** The scene. It has the same handles as the loom (loom.js), so app.js can run both in the same way. */
export class Hall {
  constructor(canvas, { max = 1.6 } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2');
    Object.assign(this, { canvas, max, quality: 1, lost: false, drawn: false }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); });
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    this.parts = Object.entries({ sky: SKY, floor: FLOOR, arch: ARCH, cloth: CLOTH, lint: LINT }).map(([name, texts]) => { const p = gl.createProgram(), s = texts.map((t, i) => make(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER, t)); s.forEach(x => gl.attachShader(p, x)); gl.linkProgram(p); return [name, p, s]; });
    this.side = gl.getExtension('KHR_parallel_shader_compile'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE1); this.rug = this.texture(carpet(), gl.REPEAT); this.resize();
  }
  /** The browser compiles the programs beside its other work; asked too early, it would stop the page until they are done. */
  ready() {
    if (this.sky) return true; const { gl, side, parts } = this; if (side && !parts.every(([, p]) => gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR))) return false;
    for (const [name, p, s] of parts) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ' ' + s.map(x => gl.getShaderInfoLog(x)).join('\n')); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } this[name] = { p, u }; }
    gl.useProgram(this.floor.p); gl.uniform3fv(this.floor.u.dye, DYES.slice(0, 4).flat()); gl.uniform1i(this.floor.u.rug, 1); return true;
  }
  /** Puts a picture on the graphics chip, with smaller copies of itself for the distance. */
  texture(what, wrap = this.gl.MIRRORED_REPEAT) {
    const gl = this.gl, t = gl.createTexture(), fine = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, what); gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const d = Math.max(.6, Math.min(devicePixelRatio || 1, this.max, Math.sqrt(2.8e6 / (w * h))) * this.quality); this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d);
  }
  use({ p, u }) { const { gl, view: v } = this; gl.useProgram(p); gl.uniform3fv(u.eye, v.eye); gl.uniform4fv(u.gaze, v.gaze); gl.uniform4fv(u.lens, v.lens); gl.uniform1f(u.T, v.T); gl.uniform4fv(u.glow, v.glow); gl.uniform4fv(u.calm, v.calm); gl.uniform1f(u.hush, v.hush); gl.uniform1f(u.beyond, v.beyond); gl.uniform2f(u.px, 2 / this.canvas.width, 2 / this.canvas.height); return u; }
  /** view: where the visitor stands and looks. scene: what stands in the hall, from far to near, and its light. */
  draw(view, scene) {
    if (this.lost || !this.canvas.width) return; try { if (!this.ready()) return; } catch (e) { console.warn(e); this.lost = true; return this.onlost?.(); }
    const { gl } = this, [c, s] = view.gaze, [fx, , lx, ly] = view.lens; this.view = view; view.glow = [-s / c * fx + lx, ly, this.canvas.width / this.canvas.height, scene.wake]; gl.viewport(0, 0, this.canvas.width, this.canvas.height); let u = this.use(this.sky); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const arches = flip => { u = this.use(this.arch); gl.uniform1f(u.flip, flip); gl.uniform1f(u.house, scene.house); for (const a of scene.arches) this.span(a, u, flip); };
    const plane = level => { u = this.use(this.floor); gl.uniform1f(u.level, level); gl.uniform1f(u.rolled, scene.rolled); gl.uniform1f(u.wide, scene.rug); gl.uniform1f(u.wake, scene.wake); gl.uniform1f(u.house, scene.house); gl.uniform3fv(u.spot, scene.spots.flatMap(x => x.at)); gl.uniform3fv(u.tint, scene.spots.flatMap(x => x.tint)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rug); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    plane(5.7); arches(-1); plane(0); let which;
    for (const x of scene.things) { const arch = x.grown !== undefined; if (arch !== which) { which = arch; u = this.use(arch ? this.arch : this.cloth); if (arch) { gl.uniform1f(u.flip, 1); gl.uniform1f(u.house, scene.house); } } arch ? this.span(x, u, 1) : this.hang(x, u); }
    gl.blendFunc(gl.ONE, gl.ONE); u = this.use(this.lint); gl.uniform1f(u.tall, this.canvas.height / 2); gl.uniform1f(u.wake, scene.wake); gl.drawArrays(gl.POINTS, 0, 120); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.drawn = true;
  }
  span(a, u, flip) { if (a.grown <= .001 || a.show <= .01) return; const { gl } = this; gl.uniform4f(u.arch, a.at[2], a.half, a.top, a.grown); gl.uniform3fv(u.dyeA, a.dyes[0]); gl.uniform3fv(u.dyeB, a.dyes[1]); gl.uniform1f(u.show, a.show * (flip < 0 ? .5 : 1)); gl.uniform1f(u.grown, a.grown); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 114, 10); }
  hang(x, u) {
    if (x.show <= .01) return; const { gl } = this, k = (x.wide || 1) / (x.size[0] / x.size[1]), f = k > 1 ? [1 / k, 1] : [1, k]; gl.uniform3fv(u.at, x.at); gl.uniform2fv(u.face, x.face); gl.uniform2fv(u.size, x.size); gl.uniform4f(u.fit, f[0], f[1], (1 - f[0]) / 2, (1 - f[1]) / 2);
    for (const n of ['rig', 'tail', 'loose', 'swing', 'lit', 'show', 'thick']) gl.uniform1f(u[n], x[n]); gl.uniform1f(u.N, x.threads); gl.uniform1f(u.ready, x.tex ? 1 : 0); gl.uniform3fv(u.dyeA, x.dyes[0]); gl.uniform3fv(u.dyeB, x.dyes[1]); gl.uniform3fv(u.door, x.door ?? [0, 0, 0]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.tex ?? this.rug); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 42, x.threads);
  }
}

/** The carpet: stepped medallions between two borders, cell by cell as they are knotted. */
function carpet() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), n = 34, m = 88, k = 6, INK = ['#1c1e66', '#8f2615', '#c98a1c', '#0f7f7d', '#d9d6cb', '#8f2615', '#1c1e66']; c.width = n * k; c.height = m * k;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = Math.abs(i - (n - 1) / 2), y = Math.abs(j % 44 - 21.5), d = Math.floor(x * .8) + Math.floor(y * .62), edge = n / 2 - x; let ink = d < 13 ? INK[Math.floor(d / 2)] : '#23257a'; if (d === 13 || d === 4) ink = '#d9d6cb';
    if (edge < 5) ink = edge < 1 || (edge > 3 && edge < 5) ? '#d9d6cb' : j % 8 < 4 === (i < n / 2) ? '#8f2615' : '#c98a1c'; g.fillStyle = ink; g.fillRect(i * k, j * k, k, k);
  }
  return c;
}

/** Leads the visitor through the hall. s counts the stops: 0 behind the curtain, 1 at the first picture, and one after the last picture the showroom. */
export class Tour {
  constructor(house, rtl) {
    const $$ = q => [...house.querySelectorAll(q)], one = (img, i) => ({ img, i, dyes: PAIRS[i % 4].map(hex), hoist: 1, fall: 0, loose: 1, lit: 0, swing: 0, sway: 0, wide: 1.5, tint: [.5, .5, .6], tail: .26, rig: 4.4, thick: .085, tex: null });
    Object.assign(this, { house, rtl, hall: house.querySelector('.hall'), world: house.querySelector('.world'), s: 0, T: 0, wake: 0, rolled: 0, turn: 0, tilt: 0, queue: [] });
    this.stops = $$('.stand:not([hidden])').map((li, i) => {
      const x = { ...one(li.querySelector('img'), i), li, name: li.querySelector('b'), side: (i % 2 ? -1 : 1) * (rtl ? 1 : -1) }; if (!x.name) return x;
      // the name in very large type, each word drawn as threads (style.css: .thr), with the code below it
      const tag = x.tag = document.createElement('span'), small = li.querySelector('small'); tag.className = 'tag'; tag.style.setProperty('--t1', PAIRS[i % 4][0]); tag.style.setProperty('--t2', PAIRS[i % 4][1]);
      x.name.replaceChildren(...x.name.textContent.trim().split(/\s+/).flatMap((w, k) => { const t = document.createElement('span'); t.className = 'thr'; t.dataset.t = t.textContent = w; t.style.setProperty('--i', k); return k ? [' ', t] : [t]; })); x.words = [...x.name.children]; x.name.after(tag); tag.append(x.name, small); return x;
    });
    const end = house.querySelector('.end img'); this.end = end && { ...one(end, 0), hoist: 0, tail: 0, rig: .1, thick: .05 }; this.measure();
  }
  /** Takes the measures of the page: once, and again when the window changes. On a phone the bars of the browser come and go: everything that matters stands in the part
      of the screen that is always free (H, 100svh), and the hall itself reaches down to the last pixel (low, 100lvh). */
  measure() {
    const W = this.W = this.world.clientWidth, H = this.H = this.world.clientHeight; this.low = this.hall.clientHeight; this.all = (this.house.offsetHeight - this.low) / H; this.tall = W / H < 1.05; this.place();
    // every name as large as its place allows: its longest word and the room below the picture set the size
    const names = this.stops.filter(x => x.tag); this.room = W * (this.tall ? .84 : .4); for (const x of names) { x.tag.style.width = this.room + 'px'; x.name.style.fontSize = '100px'; }
    const wide = names.map(x => Math.max(...x.words.map(w => w.offsetWidth))); names.forEach((x, i) => { x.large = Math.min(this.room / wide[i] * 100, W * (this.tall ? .15 : .082), H * .16); this.fit(x); });
  }
  /** Do the measures still hold? */
  fits() { return this.W === this.world.clientWidth && this.H === this.world.clientHeight && this.low === this.hall.clientHeight; }
  fit(x) { if (!x.large) return; const { H, up, F, tall } = this, free = H * (tall ? .97 - (1 - (x.word[1] - up) * F / x.R) / 2 : .82); let size = x.large; do x.name.style.fontSize = size.toFixed(1) + 'px'; while (x.tag.offsetHeight > free && (size *= .92) > 26);
    const left = Math.min(...x.words.map(w => w.offsetLeft)), right = Math.max(...x.words.map(w => w.offsetLeft + w.offsetWidth)); x.box = [(left + right - this.room) / 2, (right - left) / 2, x.tag.offsetHeight / 2]; }  // the middle of its words, half their width, half its height
  /** Where everything stands. A wide screen has the picture on one side and its name on the other, a tall one has the name below. */
  place() {
    const { stops, end, W, H, tall } = this, A = W / H, named = stops.some(x => x.tag), F = tall ? 1.7 : 2.05, up = this.up = 1.5, grown = this.arches?.map(q => q.g); this.F = F; this.lens = [F / A, F * H / this.low, 0, 1 - H / this.low];
    const [across, high, off, lift] = tall ? [.84, named ? .42 : .6, 0, named ? .24 : .06] : named ? [.45, .68, .43, 0] : [.64, .76, .16, 0], turn = (tall ? 9 : 13) * Math.PI / 180, more = (tall ? 7 : 8) * Math.PI / 180; let deep = 0;
    for (const x of stops) {
      const ratio = clamp(x.wide, tall ? .8 : .66, tall && !named ? .92 : 1.78), area = mix(3.1, 4.5, clamp((ratio - .66) / .84)), w = tall ? 1.5 : Math.sqrt(area * ratio), h = w / ratio, R = Math.max(w * F / (2 * across * A), h * F / (2 * high)), X = off * A * R / F; x.size = [w, h]; x.threads = Math.round(w * (tall ? 30 : 34)); x.R = R; x.X = X; deep = Math.max(deep, R * Math.cos(turn) - X * Math.sin(turn));
    }
    const gap = this.gap = deep + 1.15, c = Math.cos(turn), s = Math.sin(turn), aside = tall ? .1 : .14; let half = 0;
    this.way = [{ x: 0, z: -1.4, turn: 0 }]; stops.forEach((x, i) => {
      const z = deep + 1.5 + gap * i, k = x.side, b = turn + more; x.at = [k * (aside + x.R * s + x.X * c), up + lift * x.R / F, z]; x.home = x.at[1]; x.face = [Math.cos(b), k * Math.sin(b)]; const eye = { x: k * aside, z: z - x.R * c + x.X * s, turn: k * turn }; this.way.push(eye); half = Math.max(half, Math.abs(x.at[0]) + x.size[0] / 2 + .3);
      // the name hangs in the hall as well, as far away as the picture, so it comes and goes with the same step
      const u = tall ? 0 : -k * .455 * A * x.R / F, v = tall ? x.at[1] - up - x.size[1] / 2 - x.tail - .07 : 0; x.word = [eye.x + Math.sin(k * turn) * x.R + Math.cos(turn) * u, up + v, eye.z + c * x.R - Math.sin(k * turn) * u];
    });
    const last = stops.at(-1)?.at[2] ?? 2, top = Math.max(4.4, half * 1.304 + .7), door = last + gap * 1.6, dyes = i => PAIRS[i % 4].map(hex), span = (z, i, a = half, b = top) => ({ at: [0, 0, z], half: a, top: b, dyes: dyes(i), g: 0, grown: 0, show: 1, i });
    this.arches = [span(deep - 1.7, 3), ...stops.map((x, i) => span(x.at[2] + .45, i)), span(door, 1, tall ? 1.5 : 2.7, tall ? 4 : 4.6)]; this.rug = tall ? .62 : 1; this.door = door; grown?.forEach((g, i) => { this.arches[i].g = g; });
    if (end) { const h = 5.6, w = h * Math.max(.95, A * 1.06), R = .95 * Math.min(w * F / (2 * A), h * F / 2 / (2 * this.low / H - 1)); this.way.push({ x: 0, z: door + .4, turn: 0 }); end.size = [w, h]; end.at = [0, up, door + .4 + R]; end.home = up; end.face = [1, 0]; end.threads = tall ? 90 : 170; end.door = [door, tall ? 1.5 : 2.7, tall ? 4 : 4.6]; } else this.way.push({ x: 0, z: door, turn: 0 });
    // the walk along the page, in screens: the first stop comes when the curtain is out of the way, the last one leaves room for the showroom
    const n = stops.length; this.first = 1.1; this.step = (this.all - this.first - 1.4) / Math.max(1, n - 1); this.last = this.first + this.step * (n - 1);
  }
  /** Which stop belongs to a place on the page, and the other way round. */
  where(a) { const n = this.stops.length; return a < this.first ? clamp((a - .3) / (this.first - .3)) : a < this.last ? 1 + (a - this.first) / this.step : n + clamp((a - this.last) / (this.all - .5 - this.last)); }
  scroll(i) { return this.house.offsetTop + (i < this.stops.length ? this.first + i * this.step : this.all - .2) * this.H; }
  /** Between two stops the visitor walks; near a stop the walk almost rests, and never quite stands still. */
  stand(s) { const w = this.way, i = clamp(Math.floor(s), 0, w.length - 2), t = clamp(s - i), a = w[i], b = w[i + 1], ease = t => mix(t, soft(.1, .9, t), .88), e = ease(t), look = ease(clamp(t * 1.06)); return { x: mix(a.x, b.x, e), z: mix(a.z, b.z, e), turn: mix(a.turn, b.turn, look) }; }
  /** Pictures are fetched some stops ahead, and put on the graphics chip one at a time. */
  fetch(x) {
    if (x.asked) return; x.asked = true; x.img.loading = 'eager';
    const done = async () => { try { await x.img.decode(); const b = await createImageBitmap(x.img).catch(() => x.img), g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, 1, 1); x.tint = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => .25 + .75 * v / 255); this.queue.push([x, b]); } catch {} };  // tint: the light it throws on the floor
    x.img.complete && x.img.naturalWidth ? done() : x.img.addEventListener('load', done, { once: true });
  }
  /** One picture of the walk. a: how far the visitor has come, in screens; part: how far the curtain is open. */
  frame(scene, dt, a, part) {
    const { stops, end, lens, gap } = this, n = stops.length, was = this.s; this.T += dt;
    for (const x of stops) if (x.i < 3 || x.i < this.s + 3) this.fetch(x); if (end && this.s > n - 4) this.fetch(end);
    if (this.queue.length) { const [x, b] = this.queue.shift(); x.tex = scene.texture(b); const wide = (b.naturalWidth || b.width) / (b.naturalHeight || b.height); b.close?.(); if (Math.abs(wide - x.wide) > .02) { x.wide = wide; this.place(); this.fit(x); } }
    const warm = part <= 0 && !scene.drawn; if (part <= 0 && !warm) return; this.s += (this.where(a) - this.s) * (1 - Math.exp(-dt * 7)); if (Math.abs(this.s - was) > 2.5) this.s = this.where(a); const s = this.s, open = part > .07, speed = dt ? (s - was) / dt : 0; this.wake = clamp(this.wake + (open ? dt * .9 : -dt * 2));
    const at = this.stand(s), rate = dt ? (at.turn - this.turn) / dt : 0; this.turn = at.turn; this.tilt += (clamp(-rate * .035, -.028, .028) - this.tilt) * (1 - Math.exp(-dt * 4)); const eye = [at.x + Math.sin(this.T * .31) * .018, this.up + Math.sin(this.T * .43) * .012, at.z];
    const view = { eye, gaze: [Math.cos(at.turn), Math.sin(at.turn), Math.cos(this.tilt), Math.sin(this.tilt)], lens, T: this.T % 1000, calm: [0, 0, 1, 1], hush: 0, beyond: 0 }, spots = [];
    this.rolled += ((open ? Math.min(this.door - .1, eye[2] + 13) : 0) - this.rolled) * (1 - Math.exp(-dt * 2.4));
    for (const x of this.arches) { const d = x.at[2] - eye[2], near = open && d < gap * 3.7; x.wait = open ? (x.wait ?? (this.rolled < 1 ? Math.max(0, gap * 3.4 - d) * .07 : 0)) - dt : undefined; if (near && x.wait <= 0) x.g = Math.min(1, x.g + dt / 1.15); x.grown = 1 - (1 - x.g) ** 3; x.show = d > 0 ? soft(.1, 1, d) : 0; }
    for (const x of stops) {
      const r = s - x.i - 1, d = x.at[2] - eye[2], come = open ? soft(-.92, -.36, r) : 0, gone = soft(.34, .85, r), rush = clamp(Math.abs(speed) * .08 - .1, 0, .3), k = 1 - Math.exp(-dt * 7);
      // it comes down on a spring and swings out; its threads close a little later, and then the lamp goes on
      x.fall += ((1 - come - x.hoist) * 40 - x.fall * 8.6) * dt; x.hoist += x.fall * dt; x.sway += (-x.swing * 26 - x.sway * 2.1 + x.fall * 1.5 - speed * .5) * dt; x.swing = clamp(x.swing + x.sway * dt, -.6, .6);
      x.loose += (Math.min(1, Math.max(1 - soft(-.66, -.24, r), gone * .9) + rush) - x.loose) * k; x.lit += (soft(-.5, -.16, r) * (1 - gone) - x.lit) * k; x.at[1] = x.home + x.hoist * 2.7; x.show = soft(.3, 1.1, d) * (1 - soft(gap * 2.7, gap * 3.5, d)) * soft(0, .4, this.wake);
      if (x.lit > .02 && spots.length < 4) spots.push({ at: [x.at[0] * .9, x.at[2] - .7, x.lit], tint: x.tint }); this.label(x, r, view, at.turn);
    }
    if (end) { const r = s - n; end.loose += (1 - soft(.16, .66, r) - end.loose) * (1 - Math.exp(-dt * 6)); end.lit = mix(-.3, .98, soft(.05, .6, r)); end.show = soft(0, .6, this.wake); if (r > 0 && spots.length < 4) spots.push({ at: [0, this.door - .6, soft(0, .5, r) * 1.2], tint: end.tint }); }
    while (spots.length < 4) spots.push({ at: [0, 0, 0], tint: [0, 0, 0] });
    const all = [...this.arches, ...stops, ...(end ? [end] : [])]; if (warm) for (const x of all) { x.show = 1; if (x.grown === 0) x.grown = 1; }
    const things = all.filter(x => x.at[2] > eye[2] && x.show > .01).sort((p, q) => q.at[2] - p.at[2]);
    scene.draw(view, { wake: this.wake, rolled: this.rolled, rug: this.rug, spots, things, arches: things.filter(x => x.grown !== undefined), house: this.dim = mix(this.dim ?? 1, 1 - .48 * Math.max(0, ...stops.map(x => x.lit)), 1 - Math.exp(-dt * 6)) }); this.house.classList.toggle('in', s > n + .94);
  }
  /** The name comes with the picture, and the picture itself can be pressed: the photograph of the page lies unseen over the woven one. */
  label(x, r, view, turn) {
    const on = Math.abs(r) < .36, near = Math.abs(r) < .62; if (x.near !== near) { x.near = near; x.li.classList.toggle('near', near); if (!near && x.tag) x.tag.style.opacity = 0; } if (x.on !== on) { x.on = on; x.li.classList.toggle('on', on); } if (!near) return;
    const { W, H, F } = this, { eye } = view, c = Math.cos(turn), q = Math.sin(turn), see = (px, py, pz) => { const dx = px - eye[0], dz = pz - eye[2], z = Math.max(.2, dx * q + dz * c); return [W / 2 + (dx * c - dz * q) * F / z * H / 2, (1 - (py - eye[1]) * F / z) * H / 2, z]; };
    if (x.tag) {
      const [px, py, z] = see(...x.word), k = Math.min(3, x.R / z), here = soft(-.56, -.2, r) * (1 - soft(.2, .5, r)); x.tag.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,${this.tall ? 0 : -50}%) scale(${k.toFixed(4)})`; x.tag.style.opacity = here.toFixed(3);
      if (here > view.hush && x.box) { const [mid, w, h] = x.box, pad = H * .07; Object.assign(view, { hush: here, beyond: z * 1.12, calm: [(px + mid * k) / W * 2 - 1, 1 - (py + (this.tall ? h : 0)) / this.low * 2, (w * k + pad) / W * 2, (h * k + pad) / this.low * 2] }); }
    }
    if (x.img.style.opacity) return;  // pressed: it is on its way to its own page (app.js)
    const [w, h] = x.size, e = [-.5, .5].map(u => [x.at[0] + u * w * x.face[0], x.at[2] - u * w * x.face[1]]), p = e.flatMap(([ex, ez]) => [see(ex, x.at[1] + h / 2, ez), see(ex, x.at[1] - h / 2, ez)]), xs = p.map(v => v[0]), ys = p.map(v => v[1]), l = Math.min(...xs), t = Math.min(...ys); x.img.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px) scale(${((Math.max(...xs) - l) / 100).toFixed(4)},${((Math.max(...ys) - t) / 100).toFixed(4)})`;
  }
}
