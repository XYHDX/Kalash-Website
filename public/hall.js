// The Trade House is woven from one set of threads. They lie as its name first; then they fly apart and build the House itself, with its gate, towers and domes. The visitor goes in
// through the gate, and there the same threads weave one exhibit after another, picture and name, with a figure from Aleppo or Samarkand in the air between two of them, and at the end the
// showroom. The eye stays where it is: only the threads move. Plain WebGL 2, no library.
// Where everything lies is read from the page (style.css sets it, for every screen and both directions of writing), so what is woven hangs exactly where the ordinary picture and
// the ordinary words would. The graphics chip does the work; the processor only says how far it has gone.

const SHARED = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec4 V;            // the stage: width, height, how far away the eye is, the height of the floor. Everything is counted in pixels of the page, z towards the visitor
uniform float T;           // seconds
float hash(float n){ return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
`;

const VERTEX = SHARED + `
uniform sampler2D P;       // where every thread lies, one block of rows for each station: x, upper end, lower end, half its width (below zero: part of a letter)
uniform ivec2 from;        // the blocks of the two stations
uniform int way, shape;    // 0: from one station to the next over a figure, 1: into the House, 2: out of the House through its gate, 3: straight
uniform float N, seg, t, flip, rtl, slim;
uniform vec3 dye[8], fig[2];   // fig: the middle and the size of a figure, and of the House, which stands on its foot
out vec3 tone, along, pat; out vec2 restA, restB, across; out vec4 how; flat out vec3 kind;

float B, K, k, r1, r2, r3, M;   // number of the bundle, place in it (0 to 11, and -.5 to .5), three steady numbers, how many bundles there are
int ink; float seed, glow, bold, warm;   // what a figure says about its threads: a dye or a pattern, how bright, how thick, how much lamplight falls on it
const float PI = 3.14159265;
vec3 yaw(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 nod(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
float ramp(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }

/* a pointed arch: half as wide as w, straight up to s, its point at a. u: 0 at the left foot, .5 at the point, 1 at the right foot */
vec2 arch(float u, float w, float s, float a){
  float side = u < .5 ? -1. : 1., x = abs(u - .5) * 2.; if (x > .52) return vec2(side * w, s * (1. - (x - .52) / .48));
  float h = a - s, R = (w * w + h * h) / (2. * w), g = (1. - x / .52) * asin(min(1., h / R)); return vec2(side * (w - R + R * cos(g)), s + R * sin(g));
}
float under(float x, float w, float s, float a){ float h = a - s, R = (w * w + h * h) / (2. * w), d = abs(x) - w + R; return abs(x) >= w ? 0. : s + sqrt(max(0., R * R - d * d)); }
/* the outline of a dome, from its foot (0) to its tip (1) */
float onion(float u){ return (1. + .17 * sin(PI * min(1., u * 2.1))) * pow(max(0., 1. - pow(max(u, 0.), 2.1)), .82); }

vec3 theHouse(float v){
  float b = B, n = floor(M * .16); seed = warm = 0.; glow = bold = 1.;
  if (b < n) {  // the frame of the great gate, a braid of twelve threads, laid three times
    float d = (k + .5) * .125, X = .37 - d, Y = 1. - d, all = 2. * Y + 2. * X, many = floor(n / 3.), s = (mod(b, many) + v * 1.02) / many * all, layer = floor(b / many); int c = int(K); ink = c < 1 || c == 6 ? 0 : c < 4 ? 3 : c < 6 ? 2 : c < 9 ? 7 : c < 11 ? 4 : 0; bold = 1.75; s = min(s, all); d += layer * .0036;
    return vec3(s < Y ? vec2(-X, s) : s < Y + 2. * X ? vec2(s - Y - X, Y) : vec2(X, all - s), .1 - d * .5 - layer * .004);
  } b -= n; n = floor(M * .19);
  if (b < n) {  // tiles between the frame and the arch
    float rows = max(1., floor(n / 9.)), x = ((mod(b, 9.) + k + .5) / 9. - .5) * .49, y = mix(under(x, .172, .4, .72), .87, (mod(floor(b / 9.), rows) + v) / rows); ink = -1; seed = -1.; pat = vec3(x * 8.17, y * 8.17 + .1, 0.); return vec3(x, y, .03 + x * .01);  // neighbours touch: each lies a little behind the next, or they flicker
  } b -= n; n = floor(M * .18);
  if (b < n) {  // the arches of the gate, one behind the other
    float many = 9., j = mod(b, many), parts = max(1., floor(n / many)), d = (k + .5) * .026; int c = int(mod(j, 5.)); ink = c == 0 ? 3 : c == 1 ? 0 : c == 2 ? 2 : c == 3 ? 4 : 7; glow = 1.12 - j * .07;
    return vec3(arch((mod(floor(b / many), parts) + v) / parts, .172 - d, .4, .72 - d * 1.4), .025 - j * .075 - d);
  } b -= n; n = floor(M * .19);
  if (b < n) {  // the walls at both sides, in light and dark courses of stone, as in Aleppo, with a window
    float side = mod(b, 2.) * 2. - 1., many = floor(n / 2.), c = min(floor(b / 2.), many - 1.), y = (c + k + .5) / many * .63, u = v * 2. - 1., in_ = y < .12 ? 0. : under(0., .07, .17, .29) + .12 > y ? 1. : 0.; ink = mod(c, 2.) < 1. ? 0 : 7; glow = .92; if (c > many - 2.) { ink = 3; glow = 1.; }
    // where there is a window, a thread goes round behind it
    float h = y - .12 - .17, w = in_ < .5 ? 0. : h < 0. ? .062 : .062 * sqrt(max(0., 1. - h * h / .0125)), x = abs(u) < .34 && w > 0. ? sign(u + .0001) * w * smoothstep(0., .34, abs(u)) : sign(u) * mix(w, .165, w > 0. ? (abs(u) - .34) / .66 : abs(u)), deep = w > 0. ? smoothstep(.36, .2, abs(u)) : 0.; warm = deep * (.75 + .25 * smoothstep(.45, .14, y)); bold = 1.25;
    return vec3(side * (.37 + (.165 + x) * slim), y, -.03 - deep * .07 + y * .03);
  } b -= n; n = floor(M * .13);
  if (b < n) {  // two towers, wound like spools
    float side = mod(b, 2.) * 2. - 1., many = floor(n / 2.), c = min(floor(b / 2.), many - 1.), y = (c + k + .5) / many * 1.08, g = (v - .5) * 3.9, r = .047 * (1.12 - .24 * y) * (1. + .55 * smoothstep(.87, .9, y) * step(y, .95)) * (y > .95 ? sqrt(max(0., 1. - pow((y - .95) / .13, 2.))) * .95 : 1.);
    int s = int(mod(c, 4.)); ink = y > .95 ? 4 : s == 0 ? 4 : s == 1 ? 0 : s == 2 ? 7 : 3; bold = slim < 1. ? 2.5 : 1.7; return vec3(side * (.37 + .41 * slim) + r * sin(g), y + (y < .87 ? .012 * sin(g * 2.) : 0.), r * cos(g) - .02 + y * .01);
  } b -= n; n = floor(M * .1);
  if (b < n) {  // two ribbed domes, as in Samarkand
    float side = mod(b, 2.) * 2. - 1., many = floor(n / 2.), g = ((min(floor(b / 2.), many - 1.) + k + .5) / many - .5) * PI, u = v * 1.16 - .16, r = .125 * onion(u) * (1. + .05 * cos(g * 22.)); ink = cos(g * 22.) < -.45 ? 7 : 4; if (u < 0.) ink = 3; glow = .75 + .4 * cos(g);
    return vec3(side * (.37 + .165 * slim) + r * sin(g) * mix(.75, 1., slim), .63 + u * .34 + .05, r * cos(g) - .18);
  } b -= n;
  float j = mod(b, 5.), x = k + (mod(floor(b / 5.), 2.) - .5) / 24.; ink = abs(x) > .46 ? 0 : abs(x) > .36 ? 3 : abs(x) > .31 ? 7 : 2; bold = 3.4; return vec3(x * .23, .004, .1 + 1.5 * (j + v) / 5.);  // the carpet on the way in
}

/* the figures between two exhibits. Each is about one unit high, its middle at 0 */
vec3 figure(float v){
  float b = B, n, foot = (.5 - (V.w - fig[0].y) / fig[0].z) * (slim < 1. ? .35 : 1.), wide = slim < 1. ? .74 : 1.; seed = warm = 0.; glow = 1.; bold = 1.15; int c = int(K);
  if (shape == 0) {  // the star of eight points, two squares woven through each other, a smaller one in it, and a ring
    n = floor(M * .22); if (b < n) { float a = (b + v) / n * 2. * PI * 2.; ink = c < 2 || c > 9 ? 0 : 4; return nod(yaw(vec3(cos(a), sin(a), .05 * sin(a * 8.)) * (.6 + k * .045), .6 * sin(T * .55)), -.18); } b -= n;
    n = floor(M * .2); bool small = b < n; float many = small ? floor(n / 2.) : floor((M - 2. * n) / 3.), layer = small ? mod(b, 2.) : mod(b - n, 3.), s = (floor((small ? b : b - n) / (small ? 2. : 3.)) + v * 1.03) / many * 8., side = floor(s), f = fract(s), sq = side < 4. ? 0. : 1.;
    float a0 = side * PI / 2. + sq * PI / 4. + (small ? -T * .3 : T * .13), R = (small ? .24 : .54) * (1. - (k + .5) * (small ? .4 : .26)); vec2 p = mix(vec2(cos(a0), sin(a0)), vec2(cos(a0 + PI / 2.), sin(a0 + PI / 2.)), f) * R;
    float z = cos(PI * (f - .293) / .414) * smoothstep(0., .16, f) * smoothstep(1., .84, f) * (small ? .03 : .06) + layer * .012; ink = small ? (c < 2 ? 0 : c < 8 ? 4 : 0) : c < 1 ? 0 : c < 4 ? 3 : c < 7 ? 2 : c < 8 ? 0 : 1; return nod(yaw(vec3(p, small ? z - .03 : z), .6 * sin(T * .55)), -.18);
  }
  if (shape == 1) {  // a ball of yarn, and its loose end
    n = 4.; if (b < n) { float s = (b + v) / n; ink = 2; bold = 1.6; return vec3(.16 + s * 1.1, -.37 + .05 * sin(s * 15.) * s + k * .02, .2 + .14 * sin(s * 6.)); }
    float g = floor((b - n) / 7.), off = k * .62 + (mod(b, 7.) - 3.) * .012, a = mod(b, 7.) * .93 + v * 1.25 + hash(g) * 6.; vec3 e0 = normalize(vec3(hash(g + 1.), hash(g + 31.), hash(g + 67.)) * 2. - 1.), e = normalize(cross(e0, vec3(.31, .9, .2))), o = cross(e0, e);
    int s = int(mod(g, 5.)); ink = s == 0 ? 2 : s == 1 ? 3 : s == 2 ? 2 : s == 3 ? 0 : 3; bold = 2.1; glow = .85 + .2 * hash(g + 4.); return nod(yaw((cos(off) * (cos(a) * e + sin(a) * o) + sin(off) * e0) * (.36 + .06 * g * 7. / M - .03 * abs(k)), T * .4), .25);
  }
  if (shape == 2) {  // the ribbed dome of Samarkand on its drum
    float a; vec3 p; n = floor(M * .6); if (b < n) { float many = floor(n / 3.); a = (floor(b / 3.) + .5 + k * .94) / many * 2. * PI; float u = (mod(b, 3.) + v) / 3. * .995, r = .33 * onion(u) * (1. + .06 * cos(k * 2.9)); ink = c == 0 || c == 11 ? 0 : 4; bold = 1.7; glow = .72 + .42 * cos(k * 2.6); p = vec3(sin(a) * r, -.13 + u * .62, cos(a) * r); }
    else { b -= n; n = floor(M * .28); if (b < n) { float many = floor(n / 6.); a = (mod(b, many) + v) / many * 2. * PI; float y = -.5 + (floor(b / many) + k + .5) / 6. * .34; ink = -1; seed = -1.; bold = 1.5; pat = vec3(a * 2.547, y * 8.6, 0.); p = vec3(sin(a) * .325, y, cos(a) * .325); }
    else { b -= n; n = floor(M * .1); if (b < n) { a = (b + v) / n * 4. * PI; ink = c < 3 || c > 8 ? 0 : 3; bold = 1.7; p = vec3(sin(a) * .352, (b < n * .5 ? -.15 : -.5) + k * .035, cos(a) * .352); }
    else { b -= n; ink = 3; float g = k * 3.; bold = b < 1. ? 1.4 : 2.2; a = v * 6.4 + b; p = b < 1. ? vec3(k * .02 * (1. - v), .47 + v * .2, 0.) : vec3(sin(a) * .036 * cos(g), .565 + .036 * sin(g), cos(a) * .036 * cos(g)); } } }
    p = nod(yaw(p * .92, T * .22), .16); p.y += foot + .04; return p;
  }
  if (shape == 3) {  // yarn, as three strands are twisted into it
    float ply = mod(b, 3.), many = floor(M / 24.), h = floor(b / 3.), g = mod(h, 8.), s = (floor(h / 8.) + v * 1.05) / many * 2.9 - 1.45, a = s * 4.6 + ply * 2.0944 - T * .7, y = (g + .5 + k * .95) / 8. * 2. * PI - s * 9.; vec3 e = vec3(cos(a) * -.42, cos(a) * .9, sin(a)), o = vec3(sin(a) * .42, -sin(a) * .9, cos(a));
    ink = ply < 1. ? 2 : ply < 2. ? 3 : 0; if (g == 3.) ink = ply < 1. ? 3 : ply < 2. ? 0 : 1; bold = 2.1; vec3 p = vec3(.9, .42, 0.) * s + e * .125 + (e * cos(y) + o * sin(y)) * .118; return vec3(p.x * mix(1., -1., rtl), p.yz);
  }
  if (shape == 4) {  // a carpet in the wind
    float rows = max(1., floor(M / 12.)), a = (mod(b, 12.) + v) / 12. * 2. - 1., d = (mod(floor(b / 12.), rows) + k + .5) / rows * 2. - 1.; pat = vec3(a * 2.1, d * 1.3, 0.); if (abs(a) > .985) ink = 0; else if (abs(a) > .93 || abs(d) > .9) ink = 2; else { ink = -1; seed = 88.; } a *= 1. + .05 * smoothstep(.9, 1., abs(a)) * hash(B * 12. + K); bold = 1.6;
    vec3 p = vec3(a * .84 * wide, d * .47 * wide, .07 * sin(a * 3.6 - T * 2.3) + .05 * sin(d * 2.6 + a * 1.4 + T * 1.6)); return yaw(nod(p, -.92 + .08 * sin(T * .9)), .42 * sin(T * .5) + .25);
  }
  if (shape == 5) {  // yarn on its cones
    float who = mod(b, 3.) - 1., many = max(1., floor(M / 6.) - 1.), h = floor(b / 3.), row = floor(h / 2.), a = (mod(h, 2.) + v * 1.04) * PI + T * .5, y = clamp((row - .3 + k + .5 * (a - T * .5) / PI) / (many - 1.2), 0., 1.01); int w = int(who + 1.); ink = w == 0 ? 3 : w == 1 ? 2 : 4; glow = .8 + .28 * hash(row + who * 9.) + .12 * cos(k * 6.); bold = 1.7;
    if (row >= many) { y = mod(h, 2.) < 1. ? 1.01 + (k + .5) * .13 : (k - .5) * .045; ink = 0; a = v * 6.5; glow = 1.; } float r = mix(.225, .1, y) * wide * (row >= many ? y < 0. ? .95 : .84 : 1.) * (1. + .012 * cos(k * 6.)); vec3 p = nod(vec3(who * .53 * wide + r * sin(a), (y - .5) * .86, r * cos(a) + (who == 0. ? .12 : -.1)), .17); p.y += foot - .04; return p;
  }
  float j = mod(b, 7.), many = max(1., floor(M / 7.)), s = mod(floor(b / 7.), many); ink = mod(s, 2.) < 1. ? 0 : mod(j, 3.) < 1. ? 7 : mod(j, 3.) < 2. ? 2 : 1; glow = 1.1 - j * .1; bold = 2.7; vec2 p = arch((s + v) / many, .44 - (k + .5) * .1, .42, 1.02 - (k + .5) * .15);  // the arcade of a khan, light and dark stones
  return yaw(vec3(p.x, p.y - .5 + foot, .34 - j * .34), .2 * sin(T * .5));
}

vec3 stage(vec3 p, vec3 f, vec2 size){ return vec3(f.x + p.x * size.x, f.y - p.y * size.y, p.z * size.x); }
vec3 built(float v, float still){ return stage(yaw(theHouse(v), .26 * sin(T * .42) * still), fig[1], vec2(1., slim < 1. ? 1.42 : 1.) * fig[1].z); }
/* a cloth never hangs quite still */
float wave(vec2 p){ return 7. * sin(p.x * .0075 + T * .85 + sin(p.y * .006 + T * .4)) + 3. * sin(p.x * .017 - T * .6 + p.y * .008); }
vec3 lie(vec4 r, float v){ vec3 p = vec3(r.x, mix(r.y, r.z, v), 0.); if (r.w > 0.) p.z = wave(p.xy); return p; }
/* on its way every thread goes once round the middle of the stage, all in the same direction, as yarn is wound. e: how far it has come */
vec3 whirl(vec3 p, float e, float r){
  float w = sin(PI * e); vec3 m = vec3(fig[0].xy, 0.), q = p - m; q = yaw(vec3(q.x * (1. - .3 * w), q.y * (1. - .22 * w) + w * (r - .5) * V.y * .34, q.z + w * V.y * .16), (rtl > .5 ? 1. : -1.) * 2. * PI * e); return m + q;
}
float reading(vec4 r){ float x = r.x / V.x; return rtl > .5 ? 1. - x : x; }   // from where a line begins

vec4 a, b; float showA, showB, wide;   // the thread at both stations; how far it shows the colours it has there; half its width
/* the place of one point of a thread. Its head leaves first and its tail follows, so a flying thread draws its way through the air */
vec3 place(float v){
  float thin = (slim < 1. ? 1.1 : 1.3) * max(1., fig[1].z / (N * .233)); showA = showB = 0.;  // on a large screen the same threads are thicker
  if (way == 3) {  // hanging threads close up to letters
    float e = ramp(0., .5, t - .3 * r1 - .18 * reading(b) + .02 * v); showB = smoothstep(.55, 1., e); wide = mix(abs(a.w), abs(b.w), e); ink = 1; seed = 0.; glow = .7; return mix(lie(a, v), lie(b, v), e) + vec3(0., 0., V.y * .12 * sin(PI * e) * (r2 - .2));
  }
  if (way == 2) {  // forward, through the middle of the gate; what comes next rushes up from the depth of the hall. A thread that has passed the visitor is there again already, far in front, in the wall of a turning tunnel
    float gone = B > .34 * M && B < .55 * M ? .48 : .41; if (t < gone) { float walk = ramp(0., .66, t); vec3 p = built(v, 1. - walk); p.y -= walk * (fig[1].y - .42 * fig[1].z * (slim < 1. ? 1.42 : 1.) - V.y * .46); p.z += walk * V.z * 1.5; wide = thin * bold; return p; }
    float e = ramp(.34 + .16 * r1 + .03 * (1. - v), .86 + .11 * r1 + .03 * (1. - v), t), c = cos((1. - e) * 3.4), s = sin((1. - e) * 3.4); showB = smoothstep(.45, .95, e); wide = mix(thin * 1.9 * smoothstep(gone, gone + .1, t), abs(b.w), showB); ink = int(mod(B, 5.)); if (ink == 1) ink = 4;
    vec3 m = vec3(V.x * .5, V.y * .46, 0.), p = mix(vec3(cos(r2 * 6.2832 + k * .5), sin(r2 * 6.2832 + k * .5), 0.) * V.y * (.62 + .5 * fract(r1 * 7.3)) - vec3(0., 0., V.z * (.35 + 2.5 * r3 + 1.2 * v + 1.5 * (1. - smoothstep(.36, .8, t)))), lie(b, v) - m, e); return m + vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
  }
  float late = mix(r1, reading(a), .45);
  if (way == 1) {  // the letters fly apart and build the House
    float e = ramp(0., .5, t - .38 * late - .12 * v); showA = 1. - smoothstep(0., .5, e); wide = mix(mix(thin, thin * bold, smoothstep(.6, 1., e)), abs(a.w), smoothstep(.55, 1., showA)); return whirl(mix(lie(a, v), built(v, 1.), e), e, r2);
  }
  float e = ramp(0., .27, t - .17 * late - .06 * v), f = ramp(0., .27, t - .5 - .17 * mix(r3, reading(b), .5) - .06 * (1. - v)); showA = 1. - smoothstep(0., .5, e); showB = smoothstep(.5, 1., f); vec3 S = stage(figure(v), fig[0], fig[0].zz); wide = mix(mix(thin, thin * bold, smoothstep(.6, 1., e) * (1. - f)), f > 0. ? abs(b.w) : abs(a.w), smoothstep(.55, 1., max(showA, showB)));
  return f <= 0. ? whirl(mix(lie(a, v), S, e), e, r2) : whirl(mix(S, lie(b, v), f), f, r1);
}
void main(){
  float I = float(gl_InstanceID), v = float(gl_VertexID >> 1) / seg, side = float(gl_VertexID & 1) * 2. - 1.; ivec2 at = ivec2(gl_InstanceID & 1023, gl_InstanceID >> 10); a = texelFetch(P, at + ivec2(0, from.x), 0); b = texelFetch(P, at + ivec2(0, from.y), 0);
  B = floor(I / 12.); K = I - B * 12.; k = (K + .5) / 12. - .5; r1 = hash(B * 1.37 + 1.); r2 = hash(B * 2.11 + 5.); r3 = hash(B * 3.7 + 9.); M = floor(N / 12.); ink = 0; seed = warm = 0.; glow = bold = 1.; pat = vec3(0);
  // a second point close by on the same thread says where it runs; the ribbon is spread at right angles to that
  float near = v > .5 ? -.04 : .04; vec3 q = place(v + near), p = place(v); if (flip < 0.) { p.y = 2. * V.w - p.y; q.y = 2. * V.w - q.y; }
  vec2 mid = V.xy * vec2(.5, .46), d = ((q.xy - mid) / max(.06, 1. - q.z / V.z) - (p.xy - mid) / max(.06, 1. - p.z / V.z)) * sign(near); float l = length(d), w = 1. - p.z / V.z; d = l > .001 ? d / l : vec2(0, 1);
  across = vec2(-d.y, d.x) * side * (wide < .04 ? 0. : max(wide, .55 * max(w, .001))); vec2 s = p.xy - mid + across;
  gl_Position = vec4(s.x / (V.x * .5), .08 * w - s.y / (V.y * .5), w * 1.01005 - .1005, w);
  tone = ink < 0 ? vec3(0) : mix(dye[ink] * glow, vec3(1.25, .78, .3), warm); pat.z = ink < 0 ? seed : 0.; along = normalize((q - p) * vec3(1, -1, 1) * sign(near) + 1e-5); kind = vec3(a.w, b.w, I); how = vec4(side, showA, showB, p.z);
  restA = vec2(a.x + across.x, mix(a.y, a.z, v)); restB = vec2(b.x + across.x, mix(b.y, b.z, v)); across = vec2(-d.y, d.x);
}`;

const FRAGMENT = ikat => SHARED + `
uniform sampler2D A, B, LA, LB;    // the pictures and the letters of the two stations
uniform vec4 boxA, boxB, wordA, wordB; uniform vec4 fitA, fitB; uniform vec2 lod, sort, motif; uniform float flip, px; uniform vec3 dye[8], night;
in vec3 tone, along, pat; in vec2 restA, restB, across; in vec4 how; flat in vec3 kind; out vec4 o;
${ikat}
/* tiles: stars of eight points, as they are laid in Damascus and in Samarkand */
vec3 tiles(vec2 p){
  vec2 q = abs(fract(p) - .5), e = .5 - q; float s = min(max(q.x, q.y), (q.x + q.y) * .7071), t = min(max(e.x, e.y), (e.x + e.y) * .7071); return s < .1 ? dye[3] : s < .13 ? dye[0] : s < .25 ? dye[4] : s < .285 ? dye[0] : t < .09 ? dye[2] : t < .12 ? dye[0] : dye[7];
}
/* what a station shows at this place: its picture, or the pattern in its letters */
vec4 own(sampler2D pic, sampler2D word, vec4 box, vec4 fit, vec4 letters, vec2 at, float who, float l, float seed, float size, float shown){
  if (who > 0.) return vec4(textureLod(pic, (at - box.xy) / box.zw * fit.xy + fit.zw, l).rgb, 1.);
  float slip = (hash(kind.z) - .5) * .05; return vec4(ikat(vec2((at.x - letters.x - letters.z * .5) / size, (at.y - letters.y) / size + slip + T * .012), seed), mix(1., textureLod(word, (at - letters.xy) / letters.zw, 0.).r, smoothstep(.8, 1., shown)));
}
void main(){
  float side = how.x, up = sqrt(max(0., 1. - side * side)), shown = max(how.y, how.z), a = 1.; vec3 col = pat.z > 0. ? ikat(pat.xy, pat.z) : pat.z < 0. ? tiles(pat.xy) : tone;
  if (how.y > .002) { vec4 c = own(A, LA, boxA, fitA, wordA, restA, kind.x, lod.x, sort.x, motif.x, how.y); col = mix(col, c.rgb, how.y); a = mix(1., c.a, how.y); }
  if (how.z > .002) { vec4 c = own(B, LB, boxB, fitB, wordB, restB, kind.y, lod.y, sort.y, motif.y, how.z); col = mix(col, c.rgb, how.z); a = mix(1., c.a, how.z); }
  // a round, shining thread; the closer it lies in its cloth, the less of that is seen, so a photograph stays clear
  vec3 n = normalize(vec3(across * vec2(1, -1) * side, up + .001)), L = vec3(.36, .56, .75); float light = .34 + .72 * max(0., dot(n, L)), th = dot(along, normalize(L + vec3(0, 0, 1))), shine = pow(max(0., 1. - th * th), 26.) * up;
  float calm = smoothstep(.7, 1., shown) * ((how.y > how.z ? kind.x : kind.y) > 0. ? .74 : .45); col = col * mix(light, 1.02, calm) + (col * .5 + .22) * shine * .55 * (1. - calm);
  float deep = clamp(-how.w / (V.z * 7.), 0., 1.); a *= (1. - deep) * (1. - deep);
  if (flip < 0.) { float y = V.y - gl_FragCoord.y / px - V.w; a *= y < 0. ? 0. : .42 * exp(-y / (V.y * .085)); }  // in the floor
  if (a < .01) discard; o = vec4(col * a, a);
}`;

/* the room: night, a light behind what is shown, and a polished floor */
const ROOM = [SHARED + `void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., .999, 1); }`, SHARED + `
uniform vec4 lamp, gate; uniform vec3 tint, night; uniform float px; out vec4 o;
void main(){
  vec2 p = vec2(gl_FragCoord.x, 0.) / px; p.y = V.y - gl_FragCoord.y / px; float below = smoothstep(V.w - 1., V.w + 1., p.y), y = p.y > V.w ? 2. * V.w - p.y : p.y; vec2 d = (vec2(p.x, y) - lamp.xy) / lamp.z, g = (vec2(p.x, y) - gate.xy) / (gate.z * vec2(.62, 1.));
  float l = exp(-dot(d, d) * 1.7) * lamp.w, line = .5 + .5 * cos(p.x * 1.0472); vec3 c = night + (tint * l * (1. - .7 * gate.w) + vec3(1., .66, .2) * gate.w * exp(-dot(g, g) * 2.2)) * mix(1., .42, below) + vec3(.012, .013, .03) * pow(line, 6.) * (1. - below);
  c += vec3(.03, .034, .085) * below * exp(-(p.y - V.w) / (V.y * .11)); c += (hash(gl_FragCoord.x * .013 + gl_FragCoord.y * 1.71 + fract(T)) - .5) * .011; o = vec4(c, 1.);
}`];

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const DYES = ['#f3f1ea', '#5b60e6', '#d23a22', '#f2ab27', '#15a3a1', '#3fa639', '#d23a22', '#2b2d8c'].map(hex), NIGHT = [.043, .047, .141], ACROSS = 1024;

/** Draws the threads. count: how many there are; ikat: the pattern of the dyers, from loom.js. */
export class Hall {
  constructor(canvas, { max = 1.6, count = 2400, seg = 10, ikat } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2');
    Object.assign(this, { canvas, max, count, seg, quality: 1, lost: false, drawn: false, high: Math.ceil(count / ACROSS) }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); });
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    this.parts = Object.entries({ room: ROOM, yarn: [VERTEX, FRAGMENT(ikat)] }).map(([name, texts]) => { const p = gl.createProgram(), s = texts.map((t, i) => make(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER, t)); s.forEach(x => gl.attachShader(p, x)); gl.linkProgram(p); return [name, p, s]; });
    this.aside = gl.getExtension('KHR_parallel_shader_compile'); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.blank = this.texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 44, 255])); this.resize();
  }
  texture(small) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, small === gl.NEAREST ? small : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  /** The browser compiles the programs beside its other work; asked too early, it would stop the page until they are done. */
  ready() {
    if (this.room) return true; const { gl, aside, parts } = this; if (aside && !parts.every(([, p]) => gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR))) return false;
    for (const [name, p, s] of parts) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ' ' + s.map(x => gl.getShaderInfoLog(x)).join('\n') + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } this[name] = { p, u }; }
    const { p, u } = this.yarn; gl.useProgram(p); gl.uniform3fv(u.dye, DYES.flat()); gl.uniform3fv(u.night, NIGHT); ['P', 'A', 'B', 'LA', 'LB'].forEach((n, i) => gl.uniform1i(u[n], i)); gl.uniform1f(u.N, this.count); gl.uniform1f(u.seg, this.seg); gl.useProgram(this.room.p); gl.uniform3fv(this.room.u.night, NIGHT); return true;
  }
  resize() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const d = this.px = Math.max(.6, Math.min(devicePixelRatio || 1, this.max, Math.sqrt(2.4e6 / (w * h))) * this.quality); this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d); }
  /** Room for so many stations, and where the threads lie at one of them: x, upper end, lower end, half the width of each. */
  stations(n) { const gl = this.gl; if (this.where) gl.deleteTexture(this.where); this.where = this.texture(gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ACROSS, this.high * n); }
  /* threads that are not needed (from used on) lie on others, unseen */
  lay(i, rows, used) { const gl = this.gl, all = new Float32Array(ACROSS * this.high * 4); all.set(rows.subarray(0, this.count * 4)); for (let n = used; used && n < this.count; n++) { const m = (n * 97) % used * 4; all.set([all[m], all[m + 1], all[m + 2], Math.sign(all[m + 3]) * 1e-4], n * 4); } gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.where); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * this.high, ACROSS, this.high, gl.RGBA, gl.FLOAT, all); }
  /** A photograph on the graphics chip, with smaller copies of itself. */
  photo(what) { const gl = this.gl, t = this.texture(gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, what); gl.generateMipmap(gl.TEXTURE_2D); return t; }
  /** Letters: how much of every point they cover. */
  letters(old, bytes, w, h) { const gl = this.gl; if (old) gl.deleteTexture(old); const t = this.texture(gl.LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, bytes); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); return t; }
  /** a and b: two stations (see Tour); s: how far the threads have come from one to the other, over which figure, and the light in the room. */
  draw(a, b, s) {
    if (this.lost || !this.canvas.width) return; try { if (!this.ready()) return; } catch (e) { console.warn(e); this.lost = true; return this.onlost?.(); }
    const { gl, canvas, px } = this; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    let { p, u } = this.room; gl.useProgram(p); gl.uniform4fv(u.V, s.V); gl.uniform1f(u.T, s.T % 1000); gl.uniform1f(u.px, px); gl.uniform4fv(u.lamp, s.lamp); gl.uniform4fv(u.gate, s.gate); gl.uniform3fv(u.tint, s.tint); gl.drawArrays(gl.TRIANGLES, 0, 3);
    ({ p, u } = this.yarn); gl.useProgram(p); gl.uniform4fv(u.V, s.V); gl.uniform1f(u.T, s.T % 1000); gl.uniform1f(u.px, px); gl.uniform2i(u.from, a.i * this.high, b.i * this.high); gl.uniform1i(u.way, s.way); gl.uniform1i(u.shape, s.shape); gl.uniform1f(u.t, s.t); gl.uniform1f(u.rtl, s.rtl ? 1 : 0); gl.uniform1f(u.slim, s.slim); gl.uniform3fv(u.fig, s.fig);
    [this.where, a.tex ?? this.blank, b.tex ?? this.blank, a.word ?? this.blank, b.word ?? this.blank].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    for (const [n, x] of [['A', a], ['B', b]]) { gl.uniform4fv(u['box' + n], x.box ?? [0, 0, 1, 1]); gl.uniform4fv(u['fit' + n], x.fit ?? [1, 1, 0, 0]); gl.uniform4fv(u['word' + n], x.area ?? [0, 0, 1, 1]); }
    gl.uniform2f(u.lod, a.lod ?? 0, b.lod ?? 0); gl.uniform2f(u.sort, a.seed ?? 1, b.seed ?? 1); gl.uniform2f(u.motif, a.motif ?? 200, b.motif ?? 200); gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    for (const flip of [-1, 1]) { gl.uniform1f(u.flip, flip); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.seg * 2 + 2, this.count); if (flip < 0) gl.clear(gl.DEPTH_BUFFER_BIT); } this.drawn = true;
  }
}

/** Threads side by side that make up a picture (box: left, top, width, height), cut into a few rows of pieces; twelve neighbours fly as one bundle. Says how many it took. */
export function layPicture(rows, room, [x, y, w, h]) {
  const cols = Math.max(24, Math.round(Math.min(w / 3, room / 3) / 12) * 12), high = clamp(Math.floor(room / cols), 1, Math.max(2, Math.round(h / 56))), one = w / cols; let n = 0;
  for (let r = 0; r < high; r++) for (let c = 0; c < cols; c++) rows.set([x + (c + .5) * one, y + h * r / high, y + h * (r + 1) / high, one * .54], n++ * 4); return n;
}
/** Threads that make up letters. ink: how much of every point is covered, k points to a pixel of the page, from [x, y] on. The threads are as fine as their number allows. */
export function layLetters(rows, first, room, { ink, w, h, k, x, y }) {
  const find = one => { const runs = []; for (let c = 0; c * one * k < w; c++) { const l = Math.floor(c * one * k), r = Math.min(w, Math.ceil((c + 1) * one * k)); let on = -1; for (let j = 0; j <= h; j++) { let is = false; if (j < h) for (let i = l; i < r; i++) if (ink[j * w + i] > 40) { is = true; break; } if (is ? on < 0 : on >= 0) { if (!is) runs.push([x + (c + .5) * one, y + on / k - .6, y + j / k + .6]); on = is ? j : -1; } } } return runs; };
  let one = 2, runs = find(one); if (runs.length > room) runs = find(one *= runs.length / room * 1.03); while (runs.length > room) runs = find(one *= 1.05);
  // what is left over is won by cutting long threads
  let low = 4, long = 4000; for (let i = 0; i < 18; i++) { const l = (low + long) / 2; runs.reduce((n, r) => n + Math.ceil((r[2] - r[1]) / l), 0) > room ? low = l : long = l; } let n = first;
  for (const [cx, a, b] of runs) for (let i = 0, m = Math.ceil((b - a) / long); i < m && n < first + room; i++) rows.set([cx, a + (b - a) * i / m, a + (b - a) * (i + 1) / m, -one * .54], n++ * 4); return n - first;
}

/* ---------- the walk ---------- */
const rest = (a, b) => (a = clamp((a - b[0]) / (b[1] - b[0]))) * a * (3 - 2 * a), LONG = [2.3, 2.7, 2.9, 2.1], SHAPES = [0, 1, 4, 5, 3, 2, 6];  // seconds for each way of the threads, and the figures in their order

/** How the threads come from one station to another; a lies before b. The stations: 0 they hang loose, 1 the name, 2 the House, then the exhibits and the showroom. */
export const way = (a, b) => b === 2 ? 1 : a === 2 ? 2 : a === 0 ? 3 : 0;

/** The station a visitor means who moves the page without steps, with a finger for instance. a: where the page stands, in stations; go: in which direction it moves, 0 when it rests.
    Close to a station it is that one. On the way it is the next one in this direction, so the threads answer the finger at once; and if the page is left between two, it is the nearer one. */
export const aim = (a, go) => { const n = Math.round(a); return Math.abs(a - n) < .1 || !go ? n : go > 0 ? Math.ceil(a) : Math.floor(a); };

/** Tells one push of the wheel from the next. A trackpad goes on sending movement long after the fingers have left it, weaker and weaker; a wheel with notches sends equal pieces. */
export class Push {
  constructor() { this.last = this.since = -1e9; this.size = this.peak = this.way = this.sum = 0; this.told = false; }
  /** d: how far, in pixels; now: when, in milliseconds. 2: a new push. 1: the same one, with unbroken force. 0: it only runs out, or a finger only rests on the pad. */
  feel(d, now) {
    const s = Math.abs(d), way = Math.sign(d), gap = now - this.last, fresh = gap > 180 || way !== this.way || (now - this.since > 450 && s > this.size * 1.8 + 10); this.last = now;
    if (fresh) { this.since = now; this.way = way; this.size = this.peak = s; this.sum = 0; this.told = false; } else { this.size += (s - this.size) * Math.min(1, .25 + gap / 200); this.peak = Math.max(this.peak, this.size); }
    this.sum += s; if (!this.told) { if (s < 4 && this.sum < 12) return 0; this.told = true; return 2; }  // a slow notch of a mouse on a Mac is 4 pixels
    return this.size > this.peak * .6 && this.size > 3 ? 1 : 0;
  }
}

/** Leads through the hall: reads from the page where everything lies, and moves the threads at a steady pace to the station the visitor means, however fast the page has been scrolled. */
export class Tour {
  constructor(house, { rtl, seed, thrifty }) {
    const $ = s => house.querySelector(s); Object.assign(this, { house, rtl, seed, thrifty, box: $('.hall'), world: $('.world'), a: 0, b: 1, t: 0, goal: 0, clock: 0, held: 0, still: true, busy: 0, up: 1, odd: false, told: -2 });
    this.stops = [{}, { words: $('.sign') }, {}, ...[...house.querySelectorAll('.stand:not([hidden])')].map(li => ({ li, pic: li.querySelector('picture'), words: li.querySelector('b') })), ...($('.end picture') ? [{ pic: $('.end picture'), room: true }] : [])].map((x, i) => ({ ...x, i, img: x.pic?.querySelector('img') }));
    this.last = this.stops.length - 2;  // the name lies at 0 on the way through the page, the last station at last
    this.sheet = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); this.sheet.scale(1, 1);  // all words are drawn on this one; its first use takes a moment, so that is over before the threads come
  }
  /** Where the page stands, counted in stations: 0 is the name; below 0 the hall is still coming up. */
  at() { return -this.house.getBoundingClientRect().top / this.H; }
  fits() { return this.H === this.world.clientHeight && this.W === this.box.clientWidth; }
  start(hall) { this.hall = hall; hall.stations(this.stops.length); if (!this.fits()) this.measure(); }  // frame() lays the threads
  /** Reads the page again: after a change of its size, and when a font has come. */
  measure() {
    const W = this.W = this.box.clientWidth, H = this.H = this.world.clientHeight, tall = this.tall = matchMedia('(max-aspect-ratio:21/20)').matches, floor = Math.round(H * .9); this.floor = floor; this.stage = [W, this.box.clientHeight, H * 1.5, floor];
    this.fig = [W / 2, H * .47, tall ? W * .78 : Math.min(H * .72, W * .5), W / 2, floor, tall ? Math.min(W / 1.42, H * .46) : Math.min(H * .68, W / 1.75)]; for (const s of this.stops) s.laid = false;
    // at the last station the text comes first: on an upright screen the picture above it takes the height that is left, and where there is none the thread of knots makes way
    const end = this.stops.at(-1), of = el => el.getBoundingClientRect(), own = [...this.house.querySelectorAll('.welcome>*')].filter(x => x.offsetHeight); this.house.style.removeProperty('--left');
    if (end.room && own.length) { const free = H - parseFloat(getComputedStyle(end.pic.parentElement).paddingTop) - (of(own.at(-1)).bottom - of(own[0]).top) - 84; if (tall) this.house.style.setProperty('--left', `${Math.round(clamp(free, 84, H * .38))}px`); this.house.classList.toggle('full', free < (tall ? 84 : 0)); }
    for (const s of this.stops) this.fit(s); if (this.hall) for (const i of [this.a, this.b]) this.lay(i);
  }
  /** Sets the name of an exhibit in the largest letters that its place can hold. */
  fit({ li, words }) {
    if (!li || !words) return; let low = .3, high = 2; const fits = x => { words.style.setProperty('--s', x.toFixed(3)); return words.scrollWidth <= words.clientWidth && words.offsetHeight <= this.H * (this.tall ? .28 : .58); };
    if (!fits(high)) { for (let k = 0; k < 6; k++) { const x = (low + high) / 2; fits(x) ? low = x : high = x; } fits(low); }
  }
  rect(el) { const r = el.getBoundingClientRect(), o = this.box.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height]; }
  /** The words of an element as a stencil: every word where the page sets it. A line can end behind a hyphen, so the parts of such a word are taken one by one. */
  ink(el) {  // the widest rectangle of a word is the word: where a line breaks before it, Safari also counts the empty end of the line above
    const words = [], range = document.createRange(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), o = this.box.getBoundingClientRect(), family = getComputedStyle(el).getPropertyValue('--type'), k = Math.min(2, Math.max(1, this.hall.px)); let size = 0;
    for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/[^\s\-\u2010-\u2014]*[\-\u2010-\u2014]+|[^\s\-\u2010-\u2014]+/g)) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const r = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0]; if (r?.width) { size = parseFloat(getComputedStyle(n.parentElement).fontSize); words.push([m[0], r, size]); } }
    const pad = size * .2, x = Math.min(...words.map(w => w[1].left)) - o.left - pad, y = Math.min(...words.map(w => w[1].top)) - o.top - pad, w = Math.max(...words.map(w => w[1].right)) - o.left + pad - x, h = Math.max(...words.map(w => w[1].bottom)) - o.top + pad - y;
    const g = this.sheet, c = g.canvas; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); g.scale(k, k); g.direction = this.rtl ? 'rtl' : 'ltr'; g.textAlign = 'start'; g.fillStyle = '#fff';
    for (const [text, r, size] of words) { g.font = `700 ${size}px ${family}`; g.fillText(text, (this.rtl ? r.right : r.left) - o.left - x, r.top - o.top - y + g.measureText(text).fontBoundingBoxAscent); }
    const d = g.getImageData(0, 0, c.width, c.height).data, ink = new Uint8Array(c.width * c.height); for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3]; return { ink, w: c.width, h: c.height, k, x, y, size };
  }
  /** Lays the threads of one station. */
  lay(i) {
    const { hall, W, stops } = this, s = stops[i], count = hall.count, rows = new Float32Array(count * 4), high = this.stage[1]; let n = 0; s.laid = true; s.light = [W / 2, this.H * .48, Math.max(W, high) * .42, .8];
    if (i === 0) for (const many = Math.floor(count / 12); n < count; n++) rows.set([(Math.floor(n / 12) + .5) / many * W + (n % 12 - 5.5) * .14, -20, high + 20, .6], n * 4);
    if (s.pic) {
      const box = s.box = this.rect(s.pic); n = layPicture(rows, s.words ? Math.round(count * .5) : count, box); s.light = [box[0] + box[2] / 2, box[1] + box[3] / 2, Math.max(box[2], box[3]) * .8, 1];
      const w = s.img.naturalWidth, h = s.img.naturalHeight, r = w && h ? w / h / (box[2] / box[3]) : 1; s.fit = r > 1 ? [1 / r, 1, .5 - .5 / r, 0] : [1, r, 0, .5 - .5 * r]; s.lod = w ? Math.max(0, Math.log2(w * s.fit[0] / (box[2] * hall.px))) : 0;
    }
    if (s.words?.textContent.trim()) { const t = this.ink(s.words); s.word = hall.letters(s.word, t.ink, t.w, t.h); s.area = [t.x, t.y, t.w / t.k, t.h / t.k]; s.motif = t.size * 1.6; s.seed ??= this.seed(i === 1 ? 'atlas' : s.words.textContent); n += layLetters(rows, n, count - n, t); }
    hall.lay(i, rows, n);
  }
  /** Fetches the photograph of a station. Its true shape is known only then, and the page makes room for it (style.css: --r, or --room for the last one). */
  async fetch(s) {
    if (!s?.img || s.asked) return; s.asked = true; this.busy++; const { img, pic, li } = s; img.loading = 'eager';
    if (!img.complete) await new Promise(ok => { for (const e of ['load', 'error']) img.addEventListener(e, ok, { once: true }); setTimeout(ok, 12000); }); let map = null; if (img.naturalWidth) map = await createImageBitmap(img).catch(() => img.decode().then(() => img, () => null));
    this.busy--; s.come = () => { if (map) { (li ?? this.house).style.setProperty(li ? '--r' : '--room', (img.naturalWidth / img.naturalHeight).toFixed(4)); this.fit(s); s.tex = this.hall.photo(map); map.close?.(); } else { const d = pic.dataset.dye ?? 'c9ced8dfe3eac9c', all = new Uint8ClampedArray(20); for (let i = 0; i < 5; i++) all.set([0, 1, 2].map(j => parseInt(d[i * 3 + j], 16) * 17).concat(255), i * 4); s.tex = this.hall.photo(new ImageData(all, 5, 1)); } s.laid = false; };
  }
  /** Something that takes a moment is done one piece at a time, in frames in which the threads lie still: first what is needed next. */
  chores(still) {
    const near = [this.goal, this.a, this.b, this.goal + 1, this.goal - 1, ...(this.thrifty ? [] : this.stops.keys())];
    for (const i of near) { const s = this.stops[i]; if (!s) continue; if (this.busy < 2) this.fetch(s); if (s.come && (still || i === this.b || i === this.a)) { s.come(); s.come = null; return; } if (!s.laid && (still || i === this.goal)) return this.lay(i); }
  }
  ready(i) { const s = this.stops[i]; return !s.pic || !!s.tex; }
  /** One step of the threads towards the goal. */
  go(dt) {
    const { goal } = this; if (this.t <= 0 || this.t >= 1) { const here = this.t <= 0 ? this.a : this.b; if (goal === here) return true; [this.a, this.b, this.t] = here < goal ? [here, goal, 0] : [goal, here, 1]; this.held = 0; }
    let { a, b, t } = this; const kind = way(a, b), up = goal >= b ? 1 : goal <= a ? -1 : (this.up ?? 1);
    // whoever wants to go further, or elsewhere: the end that is not yet to be seen can still be exchanged
    if (goal > b && up > 0 && t < .4 && way(a, goal) === kind) b = this.b = goal; else if (goal < a && up < 0 && t > .6 && way(goal, b) === kind) a = this.a = goal;
    this.up = up; const next = up > 0 ? b : a, hurry = goal === next ? 1 : 1.7; let to = t + up * dt / LONG[kind] * hurry;
    // half way they wait, turning in the air, until the photograph of the next station is there
    const gate = kind === 0 ? .5 : kind === 2 ? (up > 0 ? .5 : 0) : kind === 3 ? 0 : 1; if (!this.ready(next) && this.held < 14 && (up > 0 ? t <= gate && to >= gate : t >= gate && to <= gate)) { to = gate; this.held += dt; this.fetch(this.stops[next]); }
    this.t = clamp(to); return false;
  }
  /** Says to the page where the visitor stands, so that it can show the words that belong there. */
  tell() {
    const { a, b, t, stops } = this, i = t < .1 ? a : t > .9 ? b : -1; if (i === this.told) return; this.told = i; const s = stops[i]; this.house.dataset.at = i === 1 ? 'name' : i === 2 ? 'house' : s?.room ? 'room' : s?.li ? 'piece' : ''; for (const x of stops) x.li?.classList.toggle('on', x === s);
  }
  frame(dt) {
    const still = this.still = this.go(dt); this.tell(); this.chores(still); this.clock += dt; if (still && dt && this.hall.drawn && (this.odd = !this.odd)) return;  // at rest every second picture is enough
    for (const i of [this.a, this.b]) if (!this.stops[i].laid) this.lay(i); const { a, b, W, H, fig, floor } = this, A = this.stops[a], B = this.stops[b], kind = way(a, b), u = this.t, t = kind === 0 ? u + .055 * Math.sin(2 * Math.PI * u) : u, e = rest(u, [.2, .8]), lamp = A.light.map((x, i) => mix(x, B.light[i], e)), S = fig[5], walk = clamp(t / .66), gone = walk ** 3 * (walk * (6 * walk - 15) + 10) * 1.5;
    const glow = kind === 1 ? rest(t, [.62, 1]) : kind === 2 ? 1 - rest(t, [.2, .52]) : 0; if (kind === 2) lamp[3] += .5 * Math.sin(Math.PI * t);
    this.hall.draw(A, B, { V: this.stage, T: this.clock, way: kind, shape: SHAPES[(a + b * 3 + 2) % 7], t, rtl: this.rtl, slim: this.tall ? .55 : 1, fig, lamp, tint: [.1, .12, .34], gate: [W / 2, mix(floor - S * (this.tall ? .4 : .3), H * .47, kind === 2 ? Math.min(1, gone) : 0), S * .3 / Math.max(.2, 1 - (kind === 2 ? gone : 0)), glow * .6] });
  }
}

/** One push of the wheel, or one key, leads to the next station and never past it; at both ends the page goes on as usual. What a trackpad sends after the fingers have left it is held back.
    One swipe counts as one push too: inside the hall the page does not follow the finger. A page that moves by itself all the same is held at the stations by style.css (.steps). */
export function steps(tour, signal) {
  const { box, last } = tour, push = new Push(), page = document.body, at = () => tour.at(), inside = a => a > -.004 && a < last + .004, sideOf = a => inside(a) ? 0 : Math.sign(a);
  // goal: the station that is held; side: from where the visitor is coming in, -1 from above, 0 when inside; finger: one is on the glass, and has moved the page (pulled); coast: when the page last ran on by itself after that
  let goal = null, side = sideOf(at()), was = at(), dir = 0, moved = -1e9, wheeled = -1e9, coast = -1e9, leaving = false, hold = false, finger = false, pulled = false, touch = null;
  const to = j => { const d = (j - at()) * tour.H; if (Math.abs(d) > .5) scrollTo({ top: scrollY + d, behavior: 'instant' }); }, enter = a => { goal ??= side < 0 ? 0 : side > 0 ? last : Math.round(clamp(a, 0, last)); side = 0; }, go = j => { leaving = false; to(goal = clamp(j, 0, last)); };
  const elsewhere = e => page.matches('.nav,.seeking') || e.target.closest?.('dialog,[role=dialog]'), out = d => goal + d < 0 || goal + d > last;
  /** Does a push (Push.feel) lead on? While the threads are on their way, only a new one does: one station further, or back. */
  const may = (kind, d) => tour.still && tour.goal === goal + 1 ? kind : kind === 2 && (d !== tour.up || ((tour.up > 0 ? tour.b : tour.a) === goal + 1 && (tour.up > 0 ? tour.t : 1 - tour.t) > .3));
  // hears every movement of the wheel, wherever the pointer is
  addEventListener('wheel', e => {
    hold = false; if (e.ctrlKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || elsewhere(e)) return;
    const kind = push.feel(e.deltaY * [1, 32, innerHeight][e.deltaMode], e.timeStamp), a = at(), d = Math.sign(e.deltaY); wheeled = performance.now(); if (!inside(a)) { goal = null; leaving = false; return; }
    if (leaving) { if (kind < 2) return; leaving = false; } const came = goal === null && side; enter(a); hold = true; if (came && kind < 2) return to(goal);  // the push that brought the visitor in ends at the first station
    if (may(kind, d)) { if (out(d)) { leaving = true; hold = false; return; } goal += d; } to(goal);
  }, { passive: true, capture: true, signal });
  box.addEventListener('wheel', e => { if (hold && e.cancelable) e.preventDefault(); }, { passive: false, signal });
  // One push of a finger is one station as well, however hard it is: in here the page does not follow the finger. It does where the walk begins and where it ends.
  box.addEventListener('touchstart', e => { const p = e.touches[0]; touch = e.touches.length > 1 || elsewhere(e) ? null : { x: p.clientX, y: p.clientY, on: e.target, far: 0, held: false, done: false }; }, { passive: true, signal });
  box.addEventListener('touchmove', e => {
    if (!touch) return; const p = e.touches[0], x = p.clientX - touch.x, y = p.clientY - touch.y, d = y < 0 ? 1 : -1; if (!x && !y) return; touch.far = Math.max(touch.far, Math.abs(x), Math.abs(y));
    if (!touch.held) { const a = at(); if (e.touches.length > 1 || !e.cancelable || Math.abs(x) > Math.abs(y) || !inside(a)) { touch = null; return; } enter(a); if (out(d)) { goal = touch = null; return; } touch.held = true; }  // decided at the first movement: later the browser would not let go of the page
    if (e.cancelable) e.preventDefault(); if (touch.done || Math.abs(y) < 14) return; touch.done = true; if (may(2, d) && !out(d)) goal += d; to(goal);
  }, { passive: false, signal });
  box.addEventListener('touchend', () => { if (touch?.held && touch.far < 10) touch.on.closest('a,.knots i')?.click(); touch = null; }, { passive: true, signal });  // a tap with an unsteady finger: held back, it would press nothing
  for (const [name, on] of [['touchstart', true], ['touchend', false], ['touchcancel', false]]) addEventListener(name, () => { finger = on; coast = !on && pulled ? performance.now() : -1e9; pulled = leaving = false; if (on) goal = null; }, { passive: true, signal });
  addEventListener('scroll', () => {
    const a = at(), now = performance.now(); if (Math.abs(a - was) > .0005) { dir = Math.sign(a - was); moved = now; was = a; } if (finger) pulled = true; else if (now - coast < 250) coast = now; if (!inside(a)) { side = sideOf(a); goal = null; leaving = false; return; }
    if (now - wheeled < 320 || ((finger || now - coast < 250) && (side || goal !== null))) { if (!leaving) { enter(a); to(goal); } }  // the wheel has moved the page although it was asked not to; or a finger has thrown it in here from outside: it goes no further than the first station
    else if (goal === null || Math.abs(a - goal) > .004) { goal = null; side = 0; }  // something else moves it: the scroll bar, a link
  }, { passive: true, signal });
  addEventListener('keydown', e => {
    const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key], a = at(); if (!d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !inside(a) || elsewhere(e) || e.target.closest?.('input,textarea,select' + (e.key === ' ' ? ',a,button,summary' : ''))) return;
    const n = (goal ?? Math.round(a)) + d; if (n < 0 || n > last) { goal = null; return; } e.preventDefault(); if (!e.repeat || tour.still) go(n);
  }, { signal });
  return {
    go, leave() { go(last); goal = null; scrollTo({ top: scrollY + tour.house.getBoundingClientRect().bottom - tour.H * .1 }); },
    /** The station to which the threads should go now, as Tour counts them. The hall is still below the screen: they hang loose; it has come up more than a third: the name. */
    goal() { const a = at(); return a < (tour.goal ? -.92 : -.62) ? 0 : 1 + (goal ?? aim(clamp(a, 0, last), finger || performance.now() - moved < 170 ? dir : 0)); }
  };
}

/** A thread with a knot for every station. It shows how far one has come, and leads elsewhere at once. */
export function knots(tour, walk) {
  const line = document.createElement('div'), past = tour.box.querySelector('.past'), all = tour.stops.slice(1).map((s, j) => { const i = document.createElement('i'); i.ariaHidden = 'true'; i.title = s.words?.textContent.trim().replace(/\s+/g, ' ') ?? ''; i.onclick = () => walk.go(j); return i; });
  line.className = 'knots'; line.append(...all); if (past) { line.append(past); past.onclick = e => { e.preventDefault(); walk.leave(); }; } tour.box.append(line); return j => all.forEach((x, i) => { x.className = i === j ? 'at' : i < j ? 'been' : ''; });
}
