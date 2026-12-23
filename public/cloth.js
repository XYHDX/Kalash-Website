// The loom: one WebGL2 cloth made of real threads. Every crossing decides which
// thread is on top, so pictures (the emblem, damask, ikat) are woven, not printed.
// The emblem as a 72 x 76 grid: 0 ground, 1 white, 2 teal, 3 green.
const logo = '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001111111111111111111111111111111111111111111111111111111110000000000000111111111111111111111111111111111111111111111111111111111111100000000001111111111111111111111111111111111111111111111111111111111111100000000001111111111111111111111111111111111111111111111111111111111111110000000001111111111111111111111111111111111111111111111111111111111111110000000001111111111111111111111111111111111111111111111111111111111111110000000001111111111111111111111111111111111111111111111111111111111111110000000001111111111111111111111111111111111111111111111111111111111111110000000001111111111111111111111111111111111111111111111111111111111111110000000001111111110000000000000000000000000000000000000000000001111111110000000001111111110000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000000000000000001111111110000000000000000000000000000000000000000000000000033333333300001111111110000000000000000000000000000000000000000000000000033333333300001111111110000000001111111110000011111111111100000200000000003333333300001111111110000000001111111110000111111111110000002220000000000033333300001111111110000000001111111110001111111111100000022222000000000003333300001111111110000000001111111110011111111111000000222222220000000000333300001111111110000000001111111110111111111110000002222222222000000000033300001111111110000000001111111111111111111100000022222222222200000000003300001111111110000000001111111111111111111000000222222222222220000000000300001111111110000000001111111111111111110000002222222222222222000000000000001111111110000000001111111111111111100000222222222222222222200000000000001111111110000000001111111111111111000002222222222222222222220000000000001111111110000000001111111111111111100000222222222222222222222000000000001111111110000000001111111111111111111000022222222222222222222200000000000111111110000000001111111111111111111100002222222022222222222220000000000011111110000000001111111111111111111100000222220002222222222222000000000001111110000000001111111111111111111110000022200000222222222222200000000000111110000000001111111110011111111111000000000000002222222222222000000000001110000000001111111110001111111111100000000000000222222222222200000000000110000000001111111110000111111111110000000000000022222222222220000000000010000000001111111100000011111111111000000000000002222222222222000000000000000000001111110000000001111111111100000000000000222222222222200000000000000000001111100000200000111111111111000000000000022222222222220000000000000000001111000002222000011111111111100000000000002222222222222000000000000000001110000222222200001111111111110000000000000222222222222200000000000000001100002222222220000000000000000000000000000022222222222222000000000000001000022222222222000000000000000000000000000002222222222222200000000000000000222222222222000000000000000000000000000000022222222222220000000000000002222222222222000000000000000000000000000000002222222222222000000000000022222222222220000000000000000000000000000000000222222222222200000000000222222222222200000000000222222222222200000000000022222222222200000000002222222222220000000000000222222222222200000000000002222222222220000000002222222222200000000000000222222222222200000000000000222222222220000000002222222222000000000000000222222222222200000000000000022222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222220000000000000000222222222222200000000000000002222222220000000002222222222222222222222222222222222222200000000022222222222222220000000002222222222222222222222222222222222222200000000222222222222222220000000002222222222222222222222222222222222222200000000222222222222222220000000002222222222222222222222222222222222222200000000222222222222222220000000002222222222222222222222222222222222222200000000222222222222222220000000002222222222222222222222222222222222222200000000222222222222222200000000000222222222222222222222222222222222222200000000222222222222222200000000000222222222222222222222222222222222222200000000222222222222222000000000000000000000000220000200200000002000000000000000000022200000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';

function createCloth(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const VS = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uA, uB;
  uniform mat4 uM; uniform vec2 uN; uniform vec3 uPtr;
  uniform float uAxis, uT, uMix, uSpread, uWave, uSeg;
  out float vS, vH, vL; out vec3 vC, vN;
  vec4 cell(ivec2 c, int half_) {
    c = clamp(c, ivec2(0), ivec2(uN) - 1);
    ivec2 p = c + ivec2(0, half_ * int(uN.y));
    float edge = step(float(c.y) / uN.y, uMix * 1.02 - .01);
    return mix(texelFetch(uA, p, 0), texelFetch(uB, p, 0), edge);
  }
  float wave(vec2 p) {
    return sin(p.x*.055 + p.y*.022 + uT*.7)*4.2 + sin(p.x*-.031 + p.y*.06 + uT*.5)*3. + sin(p.x*.12 + p.y*.018 - uT*.9)*1.1;
  }
  void main() {
    int id = gl_InstanceID; float side = float(gl_VertexID & 1)*2. - 1.;
    float t = float(gl_VertexID >> 1) / uSeg;
    int k = int(floor(t)); float f = smoothstep(0., 1., fract(t));
    bool warp = uAxis < .5;
    ivec2 a = warp ? ivec2(id, k) : ivec2(k, id), b = warp ? ivec2(id, k+1) : ivec2(k+1, id);
    float h = mix(cell(a,1).a, cell(b,1).a, f)*2. - 1.;   // 1: weft on top
    if (warp) h = -h;
    int near = fract(t) < .5 ? 0 : 1;
    vC = cell(near == 0 ? a : b, warp ? 0 : 1).rgb;
    float rnd = fract(sin(float(id)*12.9898)*43758.5453);
    float w = warp ? mix(.5, .46, uSpread) : .5;
    vec2 p = warp ? vec2(float(id) + side*w, t) : vec2(t, float(id) + side*w);
    p -= uN*.5;
    float amp = .42;
    if (!warp) {                                        // weft threads fly in from both edges
      float g = clamp(uSpread*1.7 - rnd*.7, 0., 1.); g = g*g*(3.-2.*g);
      p.x += (id % 2 == 0 ? 1. : -1.) * g * uN.x * 1.25;
      p.y += sin(p.x*.05 + rnd*6.)*g*2.;
    } else {
      p.x += sin(p.y*.09 + rnd*6.28 + uT*.6)*.34*uSpread;
      h = mix(h, sin(p.y*.13 + rnd*6.28), uSpread);
    }
    float z = wave(p)*uWave, e = .8;
    vec3 n = vec3((z - wave(p+vec2(e,0))*uWave)/e, (z - wave(p+vec2(0,e))*uWave)/e, 1.);
    vec2 d = p - uPtr.xy; float r2 = dot(d,d)/90.; float push = uPtr.z*exp(-r2);
    z -= push; n.xy -= d*push*.03;
    vN = normalize(n); vS = side; vH = h; vL = t;
    gl_Position = uM * vec4(p, z + h*amp, 1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in float vS, vH, vL; in vec3 vC, vN; out vec4 o;
  uniform float uAxis, uSheen;
  void main() {
    float s = clamp(vS, -1., 1.);
    float tw = vL*3.2 + s*1.1, fw = fwidth(tw);
    float fib = sin(tw*6.2832)*.5*(1. - smoothstep(.15, .5, fw));
    vec3 across = uAxis < .5 ? vec3(1,0,0) : vec3(0,1,0);
    vec3 along = uAxis < .5 ? vec3(0,1,0) : vec3(1,0,0);
    vec3 n = normalize(vN + across*s*.85 + along*fib*.35);
    vec3 L = normalize(vec3(-.45, .6, .72));
    float d = max(dot(n, L), 0.);
    vec3 H = normalize(L + vec3(0,0,1)); float sp = pow(max(dot(n, H), 0.), 26.)*uSheen;
    float ao = mix(.5, 1., smoothstep(-1., .6, vH)) * (1. - .35*pow(abs(s), 4.));
    o = vec4(vC*(.24 + .95*d)*ao + sp*(.25 + vC*.6), 1.);
  }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(P));
  gl.useProgram(P); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.DEPTH_TEST);
  const U = n => gl.getUniformLocation(P, n), u = {};
  for (const n of ['uA','uB','uM','uN','uPtr','uAxis','uT','uMix','uSpread','uWave','uSeg','uSheen']) u[n] = U(n);
  gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1);

  let NX, NY, SEG, W, H, asp, tex = [], rtl = true;
  const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
  const C = Object.fromEntries(Object.entries({ deep:'#232a86', ind:'#3239a0', teal:'#18a09f', sky:'#9fcbe0', white:'#f4f6fb', red:'#dc3b3b', leaf:'#5fae3a', gold:'#e8a92c', night:'#171c5c', wine:'#8f1f3a' }).map(([k,v]) => [k,hex(v)]));
  const rand = i => { const x = Math.sin(i*127.1)*43758.5453; return x - Math.floor(x); };

  // each pattern returns [warp colour, weft colour, weft on top?] for thread crossing i,j
  const patterns = [
    (i, j) => {                                               // emblem on indigo satin
      const satin = (i*2 + j) % 5 === 0, size = asp > 1 ? Math.min(66, NY*.6) : Math.min(46, NX*.62);
      const cx = asp > 1 ? NX/2 + (rtl ? -1 : 1)*(H_vis*asp*.235) : NX/2, cy = asp > 1 ? NY*.5 : NY*.5 + H_vis*.2;
      const lx = Math.floor((i - cx)/size*72 + 36), ly = Math.floor(38 - (j - cy)/size*72);
      const v = lx >= 0 && lx < 72 && ly >= 0 && ly < 76 ? +logo[ly*72 + lx] : 0;
      if (v) return [C.night, [0, C.white, [38,196,192], [126,208,84]][v], !satin];
      return [C.deep, j % 28 === 0 ? C.teal : C.ind, satin];
    },
    (i, j) => {                                               // loose yarn
      const s = [C.teal, C.white, C.ind, C.sky, C.red, C.ind, C.teal, C.gold, C.deep, C.white];
      return [s[Math.floor(rand(i)*s.length)], C.ind, (i + j) % 2 === 0];
    },
    (i, j) => {                                               // damask for upholstery
      const Pu = 30, Pv = 44; let q = i/Pu, r = j/Pv; const c = Math.floor(q); q = Math.abs(q - c - .5); r = ((r + (c % 2)*.5) % 1) - .5;
      const ogee = Math.abs(q - .25*(1 + Math.cos(r*6.283))) < .045;
      const rr = Math.hypot(q*Pu, r*Pv), th = Math.atan2(r*Pv, q*Pu), flower = rr < 6.2 + 3.2*Math.cos(th*6) && rr > 1.8, bud = rr > 10.5 && rr < 12 + 1.2*Math.cos(th*12) && q < .4;
      const on = ogee || flower || bud, satin = (i*2 + j) % 5 === 0;
      return [[17,122,124], [158,226,220], on ? !satin : satin];
    },
    (i, j) => {                                               // striped cloth
      const m = i % 36, c = m < 14 ? C.white : m < 16 ? C.red : m < 27 ? C.ind : m < 29 ? C.red : C.sky;
      return [c, C.white, (i + j) % 4 === 0];
    },
    (i, j) => {                                               // ikat: dye feathers along each warp thread
      const Pu = 38, Pv = 50, f = (rand(i) - .5)*5 + (rand(Math.floor(i/3) + 99) - .5)*4;
      const c = Math.floor(i/Pu), q = Math.abs(i/Pu - c - .5)*2, y = j + f + (c % 2)*Pv/2, r = Math.abs(((y/Pv) % 1 + 1) % 1 - .5)*2, d = q*.95 + r;
      const col = d < .2 ? C.gold : d < .38 ? C.wine : d < .56 ? C.white : d < .8 ? C.red : d < .94 ? C.white : d < 1.25 ? C.ind : d < 1.36 ? C.gold : [21,128,122];
      return [col, col.map(v => v*.72), (i*2 + j) % 5 === 0];
    }
  ];
  let H_vis = 92;
  function build() {
    tex.forEach(t => gl.deleteTexture(t)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    tex = patterns.map(fn => {
      const a = new Uint8Array(NX*NY*8);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const [w, f, l] = fn(i, j), p = (j*NX + i)*4, q = p + NX*NY*4;
        a.set([...w, 255], p); a.set([...f, l ? 255 : 0], q);
      }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NX, NY*2, 0, gl.RGBA, gl.UNSIGNED_BYTE, a);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      return t;
    });
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 700 ? 1.6 : 1.75);
    W = canvas.width = Math.round(r.width*dpr); H = canvas.height = Math.round(r.height*dpr); gl.viewport(0, 0, W, H);
    const na = W/H, land = na > 1; const ny = land ? 124 : 150; H_vis = land ? 92 : 112;
    const nx = Math.min(240, Math.ceil(H_vis*na*1.36/4)*4); asp = na;
    if (nx !== NX || ny !== NY) { NX = nx; NY = ny; SEG = land ? 3 : 2; build(); }
  }
  //            zoom   tiltX  spinZ  wave spread sheen
  const poses = [[1,    -.10,  0,     .55, 0,   .35],
                 [.2,   -.30,  .42,   .5,  1,   .5],
                 [.46,  -.62,  -.16,  .28, 0,   .75],
                 [.8,   -.36,  .2,    1.5, 0,   .3],
                 [.86,  -.08,  0,     .7,  0,   .4]];
  const ss = x => x*x*(3 - 2*x), mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c*4+r] += a[k*4+r]*b[c*4+k]; return o; };
  let ptr = [0, 0, 0], ptrT = [0, 0, 0];
  function draw(s, time, extraSpread = 0) {
    const a = Math.min(4, Math.floor(s)), b = Math.min(4, a + 1), f = s - a, g = ss(f), p = poses[a].map((v, i) => i ? v + (poses[b][i] - v)*g : v*Math.pow(poses[b][0]/v, g));
    const dist = H_vis/2/Math.tan(.2618)*p[0], cx = Math.cos(p[1]), sx = Math.sin(p[1]), cz = Math.cos(p[2]), sz = Math.sin(p[2]);
    const F = 1/Math.tan(.2618), n = 1, fr = 900;
    const proj = new Float32Array([F/(W/H),0,0,0, 0,F,0,0, 0,0,(fr+n)/(n-fr),-1, 0,0,2*fr*n/(n-fr),0]);
    const view = mul(new Float32Array([1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,-dist,1]), new Float32Array([cz,sz,0,0, -sz,cz,0,0, 0,0,1,0, 0,0,0,1]));
    for (let i = 0; i < 3; i++) ptr[i] += (ptrT[i] - ptr[i])*.08;
    const wx = ptr[0]*dist*Math.tan(.2618)*(W/H), wy = ptr[1]*dist*Math.tan(.2618);
    gl.clearColor(.07, .085, .3, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u.uM, false, mul(proj, view)); gl.uniform2f(u.uN, NX, NY);
    gl.uniform3f(u.uPtr, wx*cz + wy*sz, -wx*sz + wy*cz, ptr[2]*6*Math.min(1, p[0]*1.3));
    gl.uniform1f(u.uT, time); gl.uniform1f(u.uMix, f); gl.uniform1f(u.uWave, p[3]); gl.uniform1f(u.uSpread, Math.max(p[4], extraSpread)); gl.uniform1f(u.uSheen, p[5]); gl.uniform1f(u.uSeg, SEG);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[a]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[b]);
    gl.uniform1f(u.uAxis, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2*((NY-1)*SEG + 1), NX);
    gl.uniform1f(u.uAxis, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2*((NX-1)*SEG + 1), NY);
  }
  resize();
  return { draw, resize, setDir(r) { if (r !== rtl) { rtl = r; build(); } }, point(x, y, on) { ptrT = [x, y, on ? 1 : 0]; } };
}
